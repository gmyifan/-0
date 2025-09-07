class QRCodeGenerator {
    constructor() {
        this.inputItems = [];
        this.logoFile = null;
        this.generatedQRCodes = [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.addInputItem(); // 添加第一个输入项
    }

    bindEvents() {
        // 类型选择变化
        document.getElementById('qr-type').addEventListener('change', () => {
            this.updateAllInputItems();
        });

        // Logo上传
        document.getElementById('logo-upload').addEventListener('change', (e) => {
            this.handleLogoUpload(e);
        });

        // 添加更多按钮
        document.getElementById('add-more').addEventListener('click', () => {
            this.addInputItem();
        });

        // 清空所有按钮
        document.getElementById('clear-all').addEventListener('click', () => {
            this.clearAllInputs();
        });

        // 生成按钮
        document.getElementById('generate-btn').addEventListener('click', () => {
            this.generateQRCodes();
        });

        // 下载所有按钮
        document.getElementById('download-all').addEventListener('click', () => {
            this.downloadAllAsZip();
        });
    }

    addInputItem() {
        const itemId = Date.now() + Math.random();
        const inputItem = {
            id: itemId,
            element: null
        };

        const container = document.getElementById('input-container');
        const itemDiv = document.createElement('div');
        itemDiv.className = 'input-item';
        itemDiv.dataset.itemId = itemId;

        itemDiv.innerHTML = this.getInputItemHTML(itemId, this.inputItems.length + 1);
        container.appendChild(itemDiv);

        inputItem.element = itemDiv;
        this.inputItems.push(inputItem);

        // 绑定删除按钮事件
        const removeBtn = itemDiv.querySelector('.remove-item');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                this.removeInputItem(itemId);
            });
        }
    }

    getInputItemHTML(itemId, index) {
        const type = document.getElementById('qr-type').value;
        let inputHTML = '';

        const showRemoveBtn = this.inputItems.length > 0; // 至少保留一个输入项

        switch (type) {
            case 'url':
                inputHTML = `
                    <input type="text" class="form-input" placeholder="请输入网址，如：https://www.example.com" data-field="content">
                `;
                break;
            case 'text':
                inputHTML = `
                    <textarea class="form-textarea" placeholder="请输入要生成二维码的文本内容" data-field="content"></textarea>
                `;
                break;
            case 'phone':
                inputHTML = `
                    <input type="tel" class="form-input" placeholder="请输入电话号码，如：13800138000" data-field="content">
                `;
                break;
            case 'wifi':
                inputHTML = `
                    <div class="wifi-inputs">
                        <input type="text" class="form-input" placeholder="WiFi网络名称" data-field="ssid">
                        <input type="password" class="form-input" placeholder="WiFi密码" data-field="password">
                    </div>
                `;
                break;
        }

        return `
            <div class="input-item-header">
                <span class="input-item-title">项目 ${index}</span>
                ${showRemoveBtn ? '<button class="remove-item" type="button"><i class="fas fa-times"></i></button>' : ''}
            </div>
            ${inputHTML}
        `;
    }

    updateAllInputItems() {
        this.inputItems.forEach((item, index) => {
            const newHTML = this.getInputItemHTML(item.id, index + 1);
            item.element.innerHTML = newHTML;

            // 重新绑定删除按钮事件
            const removeBtn = item.element.querySelector('.remove-item');
            if (removeBtn) {
                removeBtn.addEventListener('click', () => {
                    this.removeInputItem(item.id);
                });
            }
        });
    }

    removeInputItem(itemId) {
        if (this.inputItems.length <= 1) {
            this.showMessage('至少需要保留一个输入项', 'error');
            return;
        }

        const itemIndex = this.inputItems.findIndex(item => item.id === itemId);
        if (itemIndex > -1) {
            this.inputItems[itemIndex].element.remove();
            this.inputItems.splice(itemIndex, 1);
            this.updateItemNumbers();
        }
    }

    updateItemNumbers() {
        this.inputItems.forEach((item, index) => {
            const title = item.element.querySelector('.input-item-title');
            if (title) {
                title.textContent = `项目 ${index + 1}`;
            }
        });
    }

    clearAllInputs() {
        // 保留第一个输入项，清空其内容
        while (this.inputItems.length > 1) {
            this.removeInputItem(this.inputItems[this.inputItems.length - 1].id);
        }

        // 清空第一个输入项的内容
        if (this.inputItems.length > 0) {
            const inputs = this.inputItems[0].element.querySelectorAll('input, textarea');
            inputs.forEach(input => input.value = '');
        }

        // 清空Logo
        this.logoFile = null;
        document.getElementById('logo-upload').value = '';
        document.getElementById('logo-preview').innerHTML = '';

        // 隐藏结果区域
        document.getElementById('results-section').classList.remove('show');
        this.generatedQRCodes = [];

        this.showMessage('已清空所有输入', 'success');
    }

    handleLogoUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // 检查文件类型
        const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
        if (!allowedTypes.includes(file.type)) {
            this.showMessage('请上传PNG、JPG或SVG格式的图片', 'error');
            return;
        }

        this.logoFile = file;
        
        // 显示预览
        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('logo-preview');
            preview.innerHTML = `
                <img src="${e.target.result}" alt="Logo预览">
                <p>Logo已上传</p>
            `;
        };
        reader.readAsDataURL(file);
    }

    async generateQRCodes() {
        const generateBtn = document.getElementById('generate-btn');
        const originalText = generateBtn.innerHTML;
        
        try {
            generateBtn.innerHTML = '<span class="loading"></span> 生成中...';
            generateBtn.disabled = true;

            // 收集所有输入数据
            const inputData = this.collectInputData();
            if (inputData.length === 0) {
                this.showMessage('请至少填写一个有效的输入项', 'error');
                return;
            }

            // 清空之前的结果
            this.generatedQRCodes = [];
            const resultsContainer = document.getElementById('qr-results');
            resultsContainer.innerHTML = '';

            // 生成二维码
            for (let i = 0; i < inputData.length; i++) {
                const data = inputData[i];
                await this.generateSingleQRCode(data, i + 1);
            }

            // 显示结果区域
            document.getElementById('results-section').classList.add('show');
            this.showMessage(`成功生成 ${inputData.length} 个二维码`, 'success');

        } catch (error) {
            console.error('生成二维码时出错:', error);
            this.showMessage('生成二维码时出现错误，请重试', 'error');
        } finally {
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        }
    }

    collectInputData() {
        const type = document.getElementById('qr-type').value;
        const data = [];

        this.inputItems.forEach((item, index) => {
            let content = '';
            let isValid = false;

            switch (type) {
                case 'url':
                case 'text':
                case 'phone':
                    const input = item.element.querySelector('[data-field="content"]');
                    content = input ? input.value.trim() : '';
                    isValid = content.length > 0;
                    break;
                case 'wifi':
                    const ssidInput = item.element.querySelector('[data-field="ssid"]');
                    const passwordInput = item.element.querySelector('[data-field="password"]');
                    const ssid = ssidInput ? ssidInput.value.trim() : '';
                    const password = passwordInput ? passwordInput.value.trim() : '';
                    
                    if (ssid && password) {
                        content = `WIFI:T:WPA;S:${ssid};P:${password};;`;
                        isValid = true;
                    }
                    break;
            }

            if (isValid) {
                data.push({
                    type,
                    content,
                    index: index + 1,
                    displayContent: type === 'wifi' ? 
                        `WiFi: ${item.element.querySelector('[data-field="ssid"]').value}` : 
                        content
                });
            }
        });

        return data;
    }

    async generateSingleQRCode(data, index) {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            
            // 二维码配置
            const qrOptions = {
                width: 256,
                height: 256,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                },
                errorCorrectionLevel: 'M'
            };

            QRCode.toCanvas(canvas, data.content, qrOptions, async (error) => {
                if (error) {
                    reject(error);
                    return;
                }

                try {
                    // 如果有Logo，添加到二维码中心
                    if (this.logoFile) {
                        await this.addLogoToCanvas(canvas);
                    }

                    // 添加圆角效果
                    this.addRoundedCorners(canvas);

                    // 创建结果项
                    this.createQRResultItem(canvas, data, index);
                    
                    // 保存到生成列表
                    this.generatedQRCodes.push({
                        canvas: canvas,
                        data: data,
                        filename: `二维码${index}`
                    });

                    resolve();
                } catch (err) {
                    reject(err);
                }
            });
        });
    }

    async addLogoToCanvas(canvas) {
        return new Promise((resolve, reject) => {
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            img.onload = () => {
                const canvasSize = canvas.width;
                const maxLogoSize = canvasSize * 0.25; // 不超过25%
                
                // 计算Logo尺寸，保持宽高比
                let logoWidth = img.width;
                let logoHeight = img.height;
                
                if (logoWidth > maxLogoSize || logoHeight > maxLogoSize) {
                    const ratio = Math.min(maxLogoSize / logoWidth, maxLogoSize / logoHeight);
                    logoWidth *= ratio;
                    logoHeight *= ratio;
                }
                
                // 计算居中位置
                const x = (canvasSize - logoWidth) / 2;
                const y = (canvasSize - logoHeight) / 2;
                
                // 添加白色背景圆形
                const bgRadius = Math.max(logoWidth, logoHeight) / 2 + 5;
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(canvasSize / 2, canvasSize / 2, bgRadius, 0, 2 * Math.PI);
                ctx.fill();
                
                // 绘制Logo
                ctx.drawImage(img, x, y, logoWidth, logoHeight);
                resolve();
            };
            
            img.onerror = reject;
            
            // 读取Logo文件
            const reader = new FileReader();
            reader.onload = (e) => {
                img.src = e.target.result;
            };
            reader.readAsDataURL(this.logoFile);
        });
    }

    addRoundedCorners(canvas) {
        const ctx = canvas.getContext('2d');
        const radius = 20;
        const width = canvas.width;
        const height = canvas.height;

        // 创建临时canvas
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext('2d');

        // 复制原始内容到临时canvas
        tempCtx.drawImage(canvas, 0, 0);

        // 清空原canvas
        ctx.clearRect(0, 0, width, height);

        // 创建圆角路径
        ctx.beginPath();
        ctx.moveTo(radius, 0);
        ctx.lineTo(width - radius, 0);
        ctx.quadraticCurveTo(width, 0, width, radius);
        ctx.lineTo(width, height - radius);
        ctx.quadraticCurveTo(width, height, width - radius, height);
        ctx.lineTo(radius, height);
        ctx.quadraticCurveTo(0, height, 0, height - radius);
        ctx.lineTo(0, radius);
        ctx.quadraticCurveTo(0, 0, radius, 0);
        ctx.closePath();

        // 裁剪并绘制
        ctx.clip();
        ctx.drawImage(tempCanvas, 0, 0);
    }

    createQRResultItem(canvas, data, index) {
        const resultsContainer = document.getElementById('qr-results');
        const itemDiv = document.createElement('div');
        itemDiv.className = 'qr-item';

        itemDiv.innerHTML = `
            <canvas width="256" height="256"></canvas>
            <div class="qr-item-info">
                <div class="qr-item-type">${this.getTypeDisplayName(data.type)}</div>
                <div class="qr-item-content">${data.displayContent}</div>
            </div>
            <div class="qr-item-actions">
                <button class="btn btn-primary btn-small download-png" data-index="${index - 1}">
                    <i class="fas fa-download"></i> PNG
                </button>
                <button class="btn btn-secondary btn-small download-jpg" data-index="${index - 1}">
                    <i class="fas fa-download"></i> JPG
                </button>
            </div>
        `;

        // 复制canvas内容
        const displayCanvas = itemDiv.querySelector('canvas');
        const displayCtx = displayCanvas.getContext('2d');
        displayCtx.drawImage(canvas, 0, 0);

        // 绑定下载事件
        itemDiv.querySelector('.download-png').addEventListener('click', (e) => {
            const btn = e.currentTarget || e.target.closest('button');
            this.downloadSingle(parseInt(btn.dataset.index, 10), 'png');
        });

        itemDiv.querySelector('.download-jpg').addEventListener('click', (e) => {
            const btn = e.currentTarget || e.target.closest('button');
            this.downloadSingle(parseInt(btn.dataset.index, 10), 'jpg');
        });

        resultsContainer.appendChild(itemDiv);
    }

    getTypeDisplayName(type) {
        const typeNames = {
            'url': '网址链接',
            'text': '纯文本',
            'phone': '电话号码',
            'wifi': 'WiFi信息'
        };
        return typeNames[type] || type;
    }

    downloadSingle(index, format) {
        if (index < 0 || index >= this.generatedQRCodes.length) return;

        const qrData = this.generatedQRCodes[index];
        const link = document.createElement('a');
        
        if (format === 'png') {
            link.download = `${qrData.filename}.png`;
            link.href = qrData.canvas.toDataURL('image/png');
        } else {
            link.download = `${qrData.filename}.jpg`;
            link.href = qrData.canvas.toDataURL('image/jpeg', 0.9);
        }
        
        link.click();
    }

    async downloadAllAsZip() {
        if (this.generatedQRCodes.length === 0) {
            this.showMessage('没有可下载的二维码', 'error');
            return;
        }

        const downloadBtn = document.getElementById('download-all');
        const originalText = downloadBtn.innerHTML;
        
        try {
            downloadBtn.innerHTML = '<span class="loading"></span> 打包中...';
            downloadBtn.disabled = true;

            const zip = new JSZip();

            // 添加PNG和JPG版本到ZIP
            this.generatedQRCodes.forEach((qrData, index) => {
                // PNG版本
                const pngData = qrData.canvas.toDataURL('image/png').split(',')[1];
                zip.file(`${qrData.filename}.png`, pngData, { base64: true });

                // JPG版本
                const jpgData = qrData.canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
                zip.file(`${qrData.filename}.jpg`, jpgData, { base64: true });
            });

            // 生成ZIP文件
            const content = await zip.generateAsync({ type: 'blob' });
            
            // 下载ZIP文件
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = `二维码合集_${new Date().toISOString().slice(0, 10)}.zip`;
            link.click();

            this.showMessage('ZIP文件下载成功', 'success');

        } catch (error) {
            console.error('打包下载时出错:', error);
            this.showMessage('打包下载时出现错误，请重试', 'error');
        } finally {
            downloadBtn.innerHTML = originalText;
            downloadBtn.disabled = false;
        }
    }

    showMessage(message, type = 'success') {
        // 移除现有消息
        const existingMessage = document.querySelector('.success-message, .error-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // 创建新消息
        const messageDiv = document.createElement('div');
        messageDiv.className = type === 'success' ? 'success-message' : 'error-message';
        messageDiv.textContent = message;

        // 插入到主内容区域顶部
        const mainContent = document.querySelector('.main-content');
        mainContent.insertBefore(messageDiv, mainContent.firstChild);

        // 3秒后自动移除
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 3000);
    }
}

(function() {
    const start = () => new QRCodeGenerator();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();