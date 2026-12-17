#阿里云短信发送验证码工具
import json
from core.config import settings


def send_verification_sms(phone: str, code: str):
    """
    通过阿里云短信服务发送验证码
    :param phone: 手机号
    :param code: 验证码
    """
    try:
        from alibabacloud_dysmsapi20170525.client import Client
        from alibabacloud_tea_openapi.models import Config
        from alibabacloud_dysmsapi20170525.models import SendSmsRequest
    except ImportError:
        raise Exception("阿里云短信SDK未安装，请运行: pip install alibabacloud_dysmsapi20170525==4.6.0")

    # 构建阿里云客户端配置
    config = Config(
        access_key_id=settings.ALIYUN_SMS_ACCESS_KEY_ID,
        access_key_secret=settings.ALIYUN_SMS_ACCESS_KEY_SECRET,
        endpoint="dysmsapi.aliyuncs.com",
    )
    client = Client(config)

    # 构建发送短信请求
    send_sms_request = SendSmsRequest(
        phone_numbers=phone,
        sign_name=settings.ALIYUN_SMS_SIGN_NAME,
        template_code=settings.ALIYUN_SMS_TEMPLATE_CODE,
        template_param=json.dumps({"code": code}),
    )

    try:
        response = client.send_sms(send_sms_request)
        # 阿里云返回的code为OK表示成功
        if response.body.code == "OK":
            return True
        else:
            raise Exception(f"短信发送失败: {response.body.message}")
    except Exception as e:
        raise Exception(f"短信发送异常: {e}")
