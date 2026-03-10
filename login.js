// 默认管理员账号
const DEFAULT_ADMIN = {
    username: 'admin',
    password: '123456'
};

// 初始化管理员账号（首次使用）
function initAdminAccount() {
    let admin = JSON.parse(localStorage.getItem('adminAccount'));
    
    if (!admin) {
        admin = {
            username: DEFAULT_ADMIN.username,
            password: DEFAULT_ADMIN.password,
            createdAt: new Date().toISOString(),
            lastModified: new Date().toISOString()
        };
        localStorage.setItem('adminAccount', JSON.stringify(admin));
    }
    
    return admin;
}

// 登录处理
function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('remember-me').checked;
    const errorMessage = document.getElementById('error-message');
    
    // 初始化管理员账号
    const admin = initAdminAccount();
    
    // 验证账号密码
    if (username === admin.username && password === admin.password) {
        // 登录成功
        const loginSession = {
            username: admin.username,
            loginTime: new Date().toISOString(),
            rememberMe: rememberMe
        };
        
        localStorage.setItem('loginSession', JSON.stringify(loginSession));
        
        // 跳转到主页
        window.location.href = 'index.html';
    } else {
        // 登录失败
        errorMessage.textContent = '账号或密码错误！';
        errorMessage.classList.add('show');
        
        // 清除密码
        document.getElementById('password').value = '';
        document.getElementById('password').focus();
        
        // 3秒后隐藏错误信息
        setTimeout(() => {
            errorMessage.classList.remove('show');
        }, 3000);
    }
}

// 页面加载时检查是否已登录
function checkLoginStatus() {
    const session = JSON.parse(localStorage.getItem('loginSession'));
    
    if (session) {
        // 检查会话是否有效（记住我可以保持7天，否则1小时）
        const loginTime = new Date(session.loginTime);
        const now = new Date();
        const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
        
        if (session.rememberMe && hoursDiff < 24 * 7) {
            // 记住我模式，7天内有效
            window.location.href = 'index.html';
        } else if (!session.rememberMe && hoursDiff < 1) {
            // 普通模式，1小时内有效
            window.location.href = 'index.html';
        } else {
            // 会话过期
            localStorage.removeItem('loginSession');
        }
    }
}

// 页面加载时执行检查
document.addEventListener('DOMContentLoaded', function() {
    checkLoginStatus();
    
    // 自动填充记住的账号
    const session = JSON.parse(localStorage.getItem('loginSession'));
    if (session && session.rememberMe) {
        document.getElementById('username').value = session.username;
        document.getElementById('remember-me').checked = true;
    }
});

// 回车键登录
document.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
        const form = document.getElementById('login-form');
        if (form) {
            form.dispatchEvent(new Event('submit'));
        }
    }
});
