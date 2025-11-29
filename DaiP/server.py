import os
import json
import tornado.ioloop
import tornado.web
import tornado.websocket
import tornado.options
from tornado.options import define, options

# 加载配置文件
def load_config():
    config_path = os.path.join(os.path.dirname(__file__), "config.json")
    with open(config_path, "r", encoding="utf-8") as f:
        return json.load(f)

# 配置选项
define("port", default=8888, help="run on the given port", type=int)

# 在线用户管理
class UserManager:
    def __init__(self):
        self.users = {}
        self.sockets = {}
    
    def add_user(self, nickname, socket):
        if nickname in self.users:
            return False
        self.users[nickname] = socket
        self.sockets[socket] = nickname
        return True
    
    def remove_user(self, socket):
        if socket in self.sockets:
            nickname = self.sockets[socket]
            del self.users[nickname]
            del self.sockets[socket]
            return nickname
        return None
    
    def get_all_users(self):
        return list(self.users.keys())

user_manager = UserManager()

# 登录处理器
class LoginHandler(tornado.web.RequestHandler):
    def get(self):
        config = load_config()
        self.render("login.html", servers=config["servers"])
    
    def post(self):
        nickname = self.get_argument("nickname")
        server = self.get_argument("server")
        
        if nickname and nickname not in user_manager.users:
            self.set_secure_cookie("user", nickname)
            self.redirect("/chat")
        else:
            self.write("昵称已存在，请重新输入")

# 聊天室处理器
class ChatHandler(tornado.web.RequestHandler):
    def get(self):
        user = self.get_secure_cookie("user")
        if not user:
            self.redirect("/")
        self.render("chat.html", user=user.decode("utf-8"))

# 退出处理器
class LogoutHandler(tornado.web.RequestHandler):
    def get(self):
        self.clear_cookie("user")
        self.redirect("/")

# WebSocket处理器
class ChatSocketHandler(tornado.websocket.WebSocketHandler):
    def open(self):
        user = self.get_secure_cookie("user")
        if user:
            user = user.decode("utf-8")
            if user_manager.add_user(user, self):
                # 发送用户加入消息
                self.broadcast_message("system", f"{user} 加入了聊天室", "join")
                # 发送在线用户列表
                self.send_online_users()
                # 发送旁白提示信息
                self.send_narration_message()
    
    def send_narration_message(self):
        """自动发送旁白提示信息"""
        narration_text = "提示：您可以使用 @电影 url 播放电影，@川小农 与AI对话"
        self.broadcast_message("system", narration_text, "text")
    
    def on_message(self, message):
        user = user_manager.sockets.get(self)
        if user:
            # 处理消息，检查是否包含@指令
            response = self.process_message(user, message)
            if response:
                self.broadcast_message(user, response["content"], response["type"])
    
    def on_close(self):
        user = user_manager.remove_user(self)
        if user:
            # 发送用户离开消息
            self.broadcast_message("system", f"{user} 离开了聊天室", "leave")
            # 更新在线用户列表
            self.send_online_users()
    
    def process_message(self, user, message):
        # 处理@电影指令
        if message.startswith("@电影"):
            parts = message.split(" ", 1)
            if len(parts) > 1:
                url = parts[1].strip()
                # 验证是否为腾讯视频URL
                tencent_domains = ["v.qq.com", "v.qq.cn", "film.qq.com", "v.tenvideo.com"]
                is_tencent_video = any(domain in url for domain in tencent_domains)
                
                if is_tencent_video:
                    # 构建解析后的电影URL
                    parsed_url = f"https://jx.m3u8.tv/jiexi/?url={url}"
                    return {
                        "type": "movie",
                        "content": parsed_url
                    }
                else:
                    # 返回错误消息，作为系统旁白
                    self.broadcast_message("system", "请提供腾讯视频的链接，格式应为：@电影 https://v.qq.com/...", "text")
                    return None
        # 处理@川小农指令（预留接口）
        elif message.startswith("@川小农"):
            return {
                "type": "ai",
                "content": "川小农AI功能正在开发中..."
            }
        # 普通消息
        return {
            "type": "text",
            "content": message
        }
    
    def broadcast_message(self, user, content, msg_type="text"):
        message = {
            "user": user,
            "content": content,
            "type": msg_type,
            "timestamp": tornado.ioloop.IOLoop.current().time()
        }
        for socket in user_manager.sockets:
            if socket != self:
                socket.write_message(json.dumps(message))
        self.write_message(json.dumps(message))
    
    def send_online_users(self):
        message = {
            "type": "users",
            "users": user_manager.get_all_users()
        }
        for socket in user_manager.sockets:
            socket.write_message(json.dumps(message))

# 主应用
class DaiPChatApp(tornado.web.Application):
    def __init__(self):
        handlers = [
            (r"/", LoginHandler),
            (r"/chat", ChatHandler),
            (r"/logout", LogoutHandler),
            (r"/ws", ChatSocketHandler),
            (r"/static/(.*)", tornado.web.StaticFileHandler, {"path": "static"}),
        ]
        settings = {
            "template_path": os.path.join(os.path.dirname(__file__), "templates"),
            "static_path": os.path.join(os.path.dirname(__file__), "static"),
            "cookie_secret": "daipp_chat_secret_key",
            "debug": True,
        }
        super(DaiPChatApp, self).__init__(handlers, **settings)

# 启动服务器
if __name__ == "__main__":
    tornado.options.parse_command_line()
    app = DaiPChatApp()
    # 监听所有网络接口，支持局域网访问
    address = "0.0.0.0"
    print(f"服务器启动在 {address}:{options.port}")
    print(f"局域网访问地址: http://{address}:{options.port}")
    app.listen(options.port, address=address)
    tornado.ioloop.IOLoop.current().start()