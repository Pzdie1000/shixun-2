// 当前用户名
let currentUser = null;
// WebSocket连接
let ws = null;
// 用户头像颜色缓存，确保同一用户始终使用相同的颜色
const userAvatarColors = {};

/**
 * 根据用户名生成唯一的随机颜色
 * @param {string} username - 用户名
 * @returns {string} 十六进制颜色代码
 */
function getUserAvatarColor(username) {
    // 如果用户颜色已存在，直接返回
    if (userAvatarColors[username]) {
        return userAvatarColors[username];
    }
    
    // 生成一组明亮的颜色选项
    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#FED766', '#FF8C42',
        '#4DB8FF', '#95E1D3', '#F38181', '#AA96DA', '#C8E9A0',
        '#F7A4A4', '#A8D8EA', '#FCE38A', '#E5D1FA', '#AA96DA'
    ];
    
    // 使用用户名的哈希值来选择颜色，确保相同用户名总是得到相同颜色
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colorIndex = Math.abs(hash) % colors.length;
    
    // 存储并返回颜色
    userAvatarColors[username] = colors[colorIndex];
    return colors[colorIndex];
}

/**
 * 获取用户名的首字母
 * @param {string} username - 用户名
 * @returns {string} 首字母
 */
function getUserInitial(username) {
    return username ? username.charAt(0).toUpperCase() : '?';
}

/**
 * 初始化聊天功能
 * @param {string} username - 当前用户名
 */
function initChat(username) {
    currentUser = username;
    
    // 建立WebSocket连接
    connectWebSocket();
    
    // 绑定发送按钮事件
    document.getElementById('send-btn').addEventListener('click', sendMessage);
    
    // 绑定回车键发送消息
    document.getElementById('message-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
}

/**
 * 建立WebSocket连接
 */
function connectWebSocket() {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/ws`;
    
    ws = new WebSocket(wsUrl);
    
    ws.onopen = function() {
        console.log('WebSocket连接已建立');
    };
    
    ws.onmessage = function(event) {
        try {
            const message = JSON.parse(event.data);
            handleMessage(message);
        } catch (e) {
            console.error('解析消息失败:', e);
        }
    };
    
    ws.onclose = function() {
        console.log('WebSocket连接已关闭');
        // 尝试重连
        setTimeout(connectWebSocket, 3000);
    };
    
    ws.onerror = function(error) {
        console.error('WebSocket错误:', error);
    };
}

/**
 * 发送消息
 */
function sendMessage() {
    const input = document.getElementById('message-input');
    let message = input.value.trim();
    
    if (message && ws.readyState === WebSocket.OPEN) {
        // 检查是否是@川小农的消息
        if (message.startsWith('@川小农')) {
            // 提取实际问题内容
            const question = message.substring('@川小农'.length).trim();
            // 处理川小农AI响应
            handleChuanXiaoNongRequest(question);
        } else {
            // 普通消息发送到服务器
            ws.send(message);
        }
        input.value = '';
    }
}

/**
 * 处理@川小农请求
 * @param {string} question - 用户问题
 */
function handleChuanXiaoNongRequest(question) {
    // 生成川小农AI的响应
    const response = generateChuanXiaoNongResponse(question);
    
    // 创建AI消息对象，分别存储用户输入和AI回复
    const aiMessage = {
        type: 'ai',
        user: currentUser,
        userInput: `@川小农 ${question}`,
        aiResponse: response
    };
    
    // 处理并显示AI消息
    handleMessage(aiMessage);
}

/**
 * 生成川小农AI的响应
 * @param {string} question - 用户问题
 * @returns {string} AI响应内容
 */
function generateChuanXiaoNongResponse(question) {
    // 转换为小写以便不区分大小写匹配
    const lowerQuestion = question.toLowerCase();
    
    // 检查是否是其他学校的问题（限定条件2）
    const otherSchools = ['清华', '北大', '复旦', '交大', '浙大', '同济', '上海交大', '中山大学', '武汉大学', '华中科技'];
    for (const school of otherSchools) {
        if (lowerQuestion.includes(school)) {
            return '🙄'; // 回复鄙视表情包
        }
    }
    
    // 检查是否是请求生成通知
    if (lowerQuestion.includes('通知') || lowerQuestion.includes('告示') || lowerQuestion.includes('公告')) {
        // 提取通知主题
        const match = question.match(/关于(.*?)的通|通知(.*?)/);
        const subject = match ? (match[1] || match[2]).trim() : '重要事项';
        
        // 提取通知内容（简化实现）
        const content = lowerQuestion.includes('内容') || lowerQuestion.includes('主要内容') 
            ? question.replace(/.*?内容[:：]?|关于.*?的通|通知.*?/, '').trim() 
            : '请全校师生知悉并遵照执行。';
        
        // 生成学校通知
        return `关于${subject}的通知\n全校师生：${content}\n\n四川农业大学\n${new Date().toLocaleDateString()}`;
    }
    
    // 检查是否是请求生成七言古诗
    if (lowerQuestion.includes('古诗') || lowerQuestion.includes('诗句') || lowerQuestion.includes('写诗') || lowerQuestion.includes('作诗')) {
        // 提取诗歌主题
        const themes = ['春', '夏', '秋', '冬', '山水', '思乡', '友情', '爱情'];
        let chosenTheme = '风景';
        
        for (const theme of themes) {
            if (lowerQuestion.includes(theme)) {
                chosenTheme = theme;
                break;
            }
        }
        
        // 返回预定义的七言古诗（简化实现）
        const poems = {
            '春': '春风又绿江南岸，明月何时照我还。\n等闲识得东风面，万紫千红总是春。',
            '夏': '接天莲叶无穷碧，映日荷花别样红。\n小荷才露尖尖角，早有蜻蜓立上头。',
            '秋': '停车坐爱枫林晚，霜叶红于二月花。\n空山新雨后，天气晚来秋。',
            '冬': '忽如一夜春风来，千树万树梨花开。\n墙角数枝梅，凌寒独自开。',
            '山水': '日照香炉生紫烟，遥看瀑布挂前川。\n天门中断楚江开，碧水东流至此回。',
            '思乡': '举头望明月，低头思故乡。\n独在异乡为异客，每逢佳节倍思亲。',
            '友情': '桃花潭水深千尺，不及汪伦送我情。\n海内存知己，天涯若比邻。',
            '爱情': '衣带渐宽终不悔，为伊消得人憔悴。\n春蚕到死丝方尽，蜡炬成灰泪始干。',
            '风景': '窗含西岭千秋雪，门泊东吴万里船。\n两个黄鹂鸣翠柳，一行白鹭上青天。'
        };
        
        return poems[chosenTheme] || poems['风景'];
    }
    
    // 处理四川农业大学相关问题
    if (lowerQuestion.includes('四川农业大学') || lowerQuestion.includes('川农') || 
        lowerQuestion.includes('校区') || lowerQuestion.includes('历史') || 
        lowerQuestion.includes('专业') || lowerQuestion.includes('成立') || 
        lowerQuestion.includes('地址')) {
        
        // 预定义的学校相关问题回答
        const schoolAnswers = [
            '四川农业大学是一所以生物科技为特色，农业科技为优势，多学科协调发展的国家"211工程"重点建设大学和国家"双一流"建设高校。',
            '四川农业大学有三个校区：雅安校区、成都校区和都江堰校区。',
            '四川农业大学前身是1906年创办的四川通省农业学堂，1956年迁至雅安独立建校为四川农学院，1985年更名为四川农业大学。',
            '四川农业大学拥有作物学、畜牧学、兽医学、林学、生物学等多个优势学科。',
            '雅安校区地址：四川省雅安市雨城区新康路46号；成都校区地址：四川省成都市温江区惠民路211号；都江堰校区地址：四川省成都市都江堰市建设路288号。'
        ];
        
        // 根据问题内容选择更相关的回答
        if (lowerQuestion.includes('校区')) {
            return schoolAnswers[1] + ' ' + schoolAnswers[4];
        } else if (lowerQuestion.includes('历史') || lowerQuestion.includes('成立')) {
            return schoolAnswers[2];
        } else if (lowerQuestion.includes('专业') || lowerQuestion.includes('学科')) {
            return schoolAnswers[3];
        } else if (lowerQuestion.includes('地址')) {
            return schoolAnswers[4];
        }
        
        // 默认回答
        return schoolAnswers[0];
    }
    
    // 检查是否是问候或自我介绍相关
    if (lowerQuestion.includes('你好') || lowerQuestion.includes('hello') || lowerQuestion.includes('hi') || 
        lowerQuestion.includes('你是谁') || lowerQuestion.includes('介绍自己') || lowerQuestion.includes('名字')) {
        return '你好！我是四川农业大学的AI小助手小蓉，很高兴为你服务！';
    }
    
    // 范围外的需求（限定条件1）
    return '滚一边去';
}

/**
 * 处理接收到的消息
 * @param {Object} message - 消息对象
 */
function handleMessage(message) {
    switch (message.type) {
        case 'text':
        case 'join':
        case 'leave':
            appendTextMessage(message);
            break;
        case 'movie':
            appendMovieMessage(message);
            break;
        case 'ai':
            appendAIMessage(message);
            break;
        case 'users':
            updateUsersList(message.users);
            break;
    }
}

/**
 * 添加文本消息到聊天区域
 * @param {Object} message - 消息对象
 */
function appendTextMessage(message) {
    const chatMessages = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    
    if (message.user === 'system') {
        messageDiv.className = 'message system';
        messageDiv.textContent = message.content;
    } else {
        const isCurrentUser = message.user === currentUser;
        messageDiv.className = isCurrentUser ? 'message user' : 'message other';
        
        // 获取用户头像颜色和首字母
        const avatarColor = getUserAvatarColor(message.user);
        const initial = getUserInitial(message.user);
        
        // 创建消息容器，头像和昵称在水平方向
        const userInfoDiv = document.createElement('div');
        userInfoDiv.className = 'message-user-info';
        userInfoDiv.innerHTML = `
            <div class="message-avatar" style="background-color: ${avatarColor}"></div>
            <span class="message-username">${message.user}</span>
        `;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = message.content; // 直接使用原始内容，不进行HTML转义
        
        messageDiv.appendChild(userInfoDiv);
        messageDiv.appendChild(contentDiv);
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * 添加电影播放消息到聊天区域
 * @param {Object} message - 消息对象
 */
function appendMovieMessage(message) {
    const chatMessages = document.getElementById('chat-messages');
    
    // 先显示谁分享了电影
    const userMessageDiv = document.createElement('div');
    const isCurrentUser = message.user === currentUser;
    userMessageDiv.className = isCurrentUser ? 'message user' : 'message other';
    
    // 获取用户头像颜色和首字母
    const avatarColor = getUserAvatarColor(message.user);
    const initial = getUserInitial(message.user);
    
    // 创建用户信息容器
    const userInfoDiv = document.createElement('div');
    userInfoDiv.className = 'message-user-info';
    userInfoDiv.innerHTML = `
        <div class="message-avatar" style="background-color: ${avatarColor}"></div>
        <span class="message-username">${message.user}</span>
    `;
    
    // 创建内容容器
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = '分享了一部电影';
    
    userMessageDiv.appendChild(userInfoDiv);
    userMessageDiv.appendChild(contentDiv);
    chatMessages.appendChild(userMessageDiv);
    
    // 再显示电影播放器
    const movieDiv = document.createElement('div');
    movieDiv.className = 'message-movie';
    // 添加宽度和高度样式，确保播放器正确显示
    movieDiv.innerHTML = `<iframe src="${message.content}" frameborder="0" allowfullscreen style="width: 100%; height: 400px;"></iframe>`;
    chatMessages.appendChild(movieDiv);
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * 添加AI消息到聊天区域
 * @param {Object} message - 消息对象
 */
function appendAIMessage(message) {
    const chatMessages = document.getElementById('chat-messages');
    
    // 先显示用户提问
    const userMessageDiv = document.createElement('div');
    const isCurrentUser = message.user === currentUser;
    userMessageDiv.className = isCurrentUser ? 'message user' : 'message other';
    
    // 获取用户头像颜色和首字母
    const avatarColor = getUserAvatarColor(message.user);
    const initial = getUserInitial(message.user);
    
    // 创建用户信息容器
    const userInfoDiv = document.createElement('div');
    userInfoDiv.className = 'message-user-info';
    userInfoDiv.innerHTML = `
        <div class="message-avatar" style="background-color: ${avatarColor}">${initial}</div>
        <span class="message-username">${message.user}</span>
    `;
    
    // 创建内容容器 - 显示用户的原始输入
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = message.userInput || message.content; // 直接使用原始内容
    
    userMessageDiv.appendChild(userInfoDiv);
    userMessageDiv.appendChild(contentDiv);
    chatMessages.appendChild(userMessageDiv);
    
    // 再显示AI回复
    const aiMessageDiv = document.createElement('div');
    aiMessageDiv.className = 'message other';
    
    // AI头像使用固定颜色和首字母
    const aiAvatarColor = '#4ECDC4'; // AI使用特定颜色
    const aiInitial = 'AI';
    
    // 创建AI用户信息容器
    const aiUserInfoDiv = document.createElement('div');
    aiUserInfoDiv.className = 'message-user-info';
    aiUserInfoDiv.innerHTML = `
        <div class="message-avatar" style="background-color: ${aiAvatarColor}"></div>
        <span class="message-username">川小农AI</span>
    `;
    
    // 创建AI内容容器 - 只显示AI的回复
    const aiContentDiv = document.createElement('div');
    aiContentDiv.className = 'message-content';
    aiContentDiv.textContent = message.aiResponse || '川小农AI功能正在开发中...'; // 直接使用AI回复内容
    
    aiMessageDiv.appendChild(aiUserInfoDiv);
    aiMessageDiv.appendChild(aiContentDiv);
    chatMessages.appendChild(aiMessageDiv);
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/**
 * 更新在线用户列表
 * @param {Array} users - 用户列表
 */
function updateUsersList(users) {
    const usersContainer = document.getElementById('users-container');
    usersContainer.innerHTML = '';
    
    users.forEach(user => {
        const userDiv = document.createElement('div');
        userDiv.className = 'user-item';
        userDiv.textContent = user + (user === currentUser ? ' (我)' : '');
        usersContainer.appendChild(userDiv);
    });
}

/**
 * HTML转义函数
 * @param {string} text - 需要转义的文本
 * @returns {string} 转义后的文本
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Emoji数据
const emojiData = {
    smileys: [
        '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
        '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
        '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜',
        '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏'
    ],
    people: [
        '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤏', '✌️',
        '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕',
        '👇', '☝️', '👍', '👎', '👊', '✊', '🤛', '🤜',
        '👏', '🙌', '👐', '🤲', '🙏', '✍️', '💪', '🦾'
    ],
    nature: [
        '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
        '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔',
        '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺',
        '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞'
    ],
    food: [
        '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇',
        '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝',
        '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🌽',
        '🥕', '🧄', '🧅', '🥔', '🍠', '🥐', '🥖', '🍞'
    ],
    activities: [
        '⚽', '🏀', '🏈', '⚾', '🥎', '🏐', '🏉', '🎾',
        '🥏', '🎳', '🏏', '🏑', '🏒', '🥍', '🏓', '🏸',
        '🥊', '🥋', '🎽', '🏋️‍♂️', '🤺', '🤸‍♂️', '🤼‍♂️', '🤾‍♂️',
        '🏌️‍♂️', '🏇', '🧘‍♂️', '🚴‍♂️', '🚵‍♂️', '🤽‍♂️', '🤸‍♀️', '🤾‍♀️'
    ],
    travel: [
        '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑',
        '🚒', '🚐', '🚚', '🚛', '🚜', '🏍️', '🛵', '🚲',
        '🛴', '🚏', '🛣️', '🛤️', '⛽', '🚨', '🚥', '🚦',
        '🚧', '⚓', '🚢', '🛳️', '⛵', '🛥️', '✈️', '🛩️'
    ],
    objects: [
        '💻', '🖥️', '🖨️', '⌨️', '🖱️', '🖲️', '💽', '💾',
        '💿', '📀', '📱', '📲', '☎️', '📞', '📟', '📠',
        '💡', '🔦', '🏮', '🕯️', '🪔', '📔', '📕', '📗',
        '📘', '📙', '📚', '📖', '✏️', '🖋️', '🖊️', '🖌️'
    ],
    symbols: [
        '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔',
        '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝',
        '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙',
        '👏', '🙌', '👐', '🤲', '🙏', '✊', '👊', '✋'
    ]
};

// 获取所有emoji的数组
function getAllEmojis() {
    let allEmojis = [];
    Object.values(emojiData).forEach(category => {
        allEmojis = allEmojis.concat(category);
    });
    return allEmojis;
}

/**
 * 初始化emoji选择器
 */
function initEmojiPicker() {
    const emojiBtn = document.getElementById('emoji-btn');
    const emojiPicker = document.getElementById('emoji-picker');
    const emojiContainer = document.getElementById('emoji-container');
    const categoryBtns = document.querySelectorAll('.emoji-category-btn');
    const messageInput = document.getElementById('message-input');
    
    // 初始显示所有emoji
    renderEmojis('all');
    
    // 显示/隐藏emoji选择器
    emojiBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        emojiPicker.classList.toggle('show');
    });
    
    // 点击页面其他地方关闭emoji选择器
    document.addEventListener('click', function(e) {
        if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
            emojiPicker.classList.remove('show');
        }
    });
    
    // 分类切换
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // 更新active状态
            categoryBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // 渲染对应的emoji
            const category = this.getAttribute('data-category');
            renderEmojis(category);
        });
    });
    
    /**
     * 渲染指定分类的emoji
     * @param {string} category - 分类名称
     */
    function renderEmojis(category) {
        emojiContainer.innerHTML = '';
        let emojis = category === 'all' ? getAllEmojis() : emojiData[category];
        
        emojis.forEach(emoji => {
            const emojiBtn = document.createElement('button');
            emojiBtn.className = 'emoji-item';
            emojiBtn.textContent = emoji;
            emojiBtn.addEventListener('click', function() {
                insertEmoji(emoji);
            });
            emojiContainer.appendChild(emojiBtn);
        });
    }
    
    /**
     * 在输入框中插入emoji
     * @param {string} emoji - 要插入的emoji
     */
    function insertEmoji(emoji) {
        const input = messageInput;
        const startPos = input.selectionStart;
        const endPos = input.selectionEnd;
        const text = input.value;
        
        // 在光标位置插入emoji
        input.value = text.substring(0, startPos) + emoji + text.substring(endPos);
        
        // 设置光标位置到emoji后面
        input.focus();
        const newPosition = startPos + emoji.length;
        input.setSelectionRange(newPosition, newPosition);
        
        // 关闭emoji选择器
        emojiPicker.classList.remove('show');
    }
}

// 修改initChat函数，添加emoji选择器初始化
const originalInitChat = initChat;
initChat = function(username) {
    originalInitChat(username);
    initEmojiPicker();
};