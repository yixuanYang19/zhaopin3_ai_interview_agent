#QQ邮箱发送验证码工具
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from core.config import settings


def send_verification_email(to_email: str, code: str):
    """
    通过QQ邮箱SMTP发送验证码
    :param to_email: 收件人邮箱
    :param code: 验证码
    """
    # QQ邮箱 SMTP 服务器配置
    smtp_host = "smtp.qq.com"
    smtp_port = 465  # SSL端口
    sender_email = settings.QQ_EMAIL_ADDRESS
    auth_code = settings.QQ_EMAIL_AUTH_CODE

    # 构建邮件内容
    msg = MIMEMultipart()
    msg["From"] = sender_email
    msg["To"] = to_email
    msg["Subject"] = "登录验证码"

    # 邮件正文
    body = f"""
    <html>
    <body>
    <h2>登录验证码</h2>
    <p>您的登录验证码是：</p>
    <h1 style="color:blue; font-size:32px;">{code}</h1>
    <p>验证码有效期为5分钟，请尽快使用。</p>
    <p>如非本人操作，请忽略此邮件。</p>
    </body>
    </html>
    """
    msg.attach(MIMEText(body, "html", "utf-8"))

    # 发送邮件
    try:
        # 使用SSL连接QQ邮箱SMTP服务器
        server = smtplib.SMTP_SSL(smtp_host, smtp_port)
        server.login(sender_email, auth_code)
        server.sendmail(sender_email, to_email, msg.as_string())
        server.quit()
        return True
    except Exception as e:
        raise Exception(f"邮件发送失败: {e}")
