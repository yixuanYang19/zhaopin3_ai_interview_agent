import requests
from core.config import settings
from models.JobModel import JobModel
from datetime import datetime


class JobSpider:
    URL = "https://fe-api.zhaopin.com/c/i/search/positions"
    METHOD = "post"
    HEADERS = {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0",
        "content-type":"application/json;charset=utf-8"
    }
    BASE_DATA = {
        "order": 4,
        "actionid": "25b10445-3b4a-4105-9ba4-fc5bd8f263d7",
        "eventScenario": "pcSearchedSouSearch",
        "anonymous": 1,
        "clickFilterBlackCompany": False,
        "platform": 13,
        "version": "0.0.0"
    }

    def search_job(self, keyword: str, city: str = "801", page: int = 1, page_size: int = 20):
        # 每次请求复制一份，杜绝并发参数覆盖
        req_data = self.BASE_DATA.copy()
        req_data["S_SOU_FULL_INDEX"] = keyword
        req_data["S_SOU_WORK_CITY"] = city
        req_data["pageSize"] = page_size
        req_data["pageIndex"] = page

        url = f"{self.URL}?MmEwMD={settings.MmEwMD}&c1K5tw0w6_={settings.c1K5tw0w6_}"
        print(f"[爬虫] 请求URL: {self.URL}?MmEwMD=...&c1K5tw0w6_=...")
        print(f"[爬虫] 请求参数: keyword={keyword}, city={city}, page={page}, page_size={page_size}")
        try:
            resp = requests.request(self.METHOD, url, headers=self.HEADERS, json=req_data, timeout=10)
            print(f"[爬虫] 响应状态码: {resp.status_code}")
            resp.raise_for_status()
            data = resp.json()
            print(f"[爬虫] 响应code: {data.get('code')}, apiCode: {data.get('apiCode')}, msg: {data.get('msg')}")

            if data.get("code") != 200 and data.get("apiCode") != 200:
                print(f"[爬虫] 业务错误：{data.get('msg')}")
                return []

            result_list = data.get("data", {}).get("list", [])
            print(f"[爬虫] 获取原始 {len(result_list)} 条岗位")
            return result_list

        except Exception as e:
            print(f"[爬虫] 请求异常: {str(e)}")
            # 网络/超时/403反爬等异常，直接返回空数组，不返回假数据
            return []

    def _safe_get(self, data: dict, *keys, default=""):
        """安全取嵌套字典，防止某字段缺失直接崩溃"""
        current = data
        for k in keys:
            if not isinstance(current, dict):
                return default
            current = current.get(k)
            if current is None:
                return default
        return current

    def parse_job(self, keyword: str, city: str = "801", page: int = 1, page_size: int = 20) -> list[JobModel]:
        raw_jobs = self.search_job(keyword, city, page, page_size)
        job_list = []
        for job in raw_jobs:
            job_name = self._safe_get(job, "jobDetailData", "position", "base", "positionName")
            company_name = job.get("companyName", "")
            address = self._safe_get(job, "jobDetailData", "position", "workLocation", "workAddress")
            salary = self._safe_get(job, "jobDetailData", "position", "base", "salary")
            experience = self._safe_get(job, "jobDetailData", "position", "base", "positionWorkingExp")
            education = self._safe_get(job, "jobDetailData", "position", "base", "education")
            description = self._safe_get(job, "jobDetailData", "position", "desc", "description")

            job_list.append(JobModel(
                job_name=job_name,
                company_name=company_name,
                address=address,
                salary=salary,
                experience=experience,
                education=education,
                description=description,
                create_time=datetime.now()
            ))
        return job_list


job_spider = JobSpider()
