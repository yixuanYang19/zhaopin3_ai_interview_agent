from concurrent.futures import ThreadPoolExecutor, Future
from core.config import settings
import uuid
import traceback


class ThreadPoolUtil:
    """
    线程池工具类
    """
    def __init__(self):
        # 初始化线程池
        self.thread_pool = ThreadPoolExecutor(max_workers=settings.MAX_WORKERS)

    def submit_task(self, task, *args, **kwargs):
        """
        提交任务到线程池
        """
        print(f"[线程池] 提交任务: {task.__name__ if hasattr(task, '__name__') else task}")
        future = self.thread_pool.submit(task, *args, **kwargs)
        
        # 添加异常回调
        def done_callback(f: Future):
            try:
                result = f.result()
                print(f"[线程池] 任务完成: {task.__name__ if hasattr(task, '__name__') else task}, 结果: {result}")
            except Exception as e:
                print(f"[线程池] 任务异常: {task.__name__ if hasattr(task, '__name__') else task}, 错误: {e}")
                traceback.print_exc()
        
        future.add_done_callback(done_callback)
        return future

    def shutdown(self):
        """
        关闭线程池
        """
        self.thread_pool.shutdown()
       
thread_pool_util = ThreadPoolUtil()
