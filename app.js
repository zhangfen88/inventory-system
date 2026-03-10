// 数据存储
let products = JSON.parse(localStorage.getItem('products')) || [];
let incomingRecords = JSON.parse(localStorage.getItem('incomingRecords')) || [];
let outgoingRecords = JSON.parse(localStorage.getItem('outgoingRecords')) || [];
let batchRecords = JSON.parse(localStorage.getItem('batchRecords')) || [];
let accounts = JSON.parse(localStorage.getItem('accounts')) || [];
let currentEditProductId = null;
let currentAlertFilter = 'all';
let currentExpiryFilter = 'all';
let currentImportType = '';

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    updateDashboard();
    renderProductList();
    renderIncomingList();
    renderOutgoingList();
    renderInventoryList();
    renderAlertList();
    renderExpiryList();
    renderAccountList();
    setDefaultDates();
    updateCategoryFilter();
});

// 标签页切换
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            document.getElementById(tabId).classList.add('active');

            if (tabId === 'dashboard') {
                updateDashboard();
            } else if (tabId === 'inventory') {
                renderInventoryList();
                renderAlertList();
            } else if (tabId === 'alerts') {
                renderAlertList();
            } else if (tabId === 'expiry') {
                renderExpiryList();
            } else if (tabId === 'accounts') {
                renderAccountList();
            }
        });
    });
}

// 设置默认日期
function setDefaultDates() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('incoming-date').value = today;
    document.getElementById('outgoing-date').value = today;
}

// 保存数据到 localStorage
function saveData() {
    localStorage.setItem('products', JSON.stringify(products));
    localStorage.setItem('incomingRecords', JSON.stringify(incomingRecords));
    localStorage.setItem('outgoingRecords', JSON.stringify(outgoingRecords));
    localStorage.setItem('batchRecords', JSON.stringify(batchRecords));
    localStorage.setItem('accounts', JSON.stringify(accounts));
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 生成单号（日期+序号）
function generateOrderNo(prefix) {
    const date = new Date();
    const dateStr = date.getFullYear() + 
                   String(date.getMonth() + 1).padStart(2, '0') + 
                   String(date.getDate()).padStart(2, '0');
    
    // 获取当天已有的单号数量
    let existingCount = 0;
    if (prefix === 'RK') {
        existingCount = incomingRecords.filter(r => r.orderNo.includes(dateStr)).length;
    } else if (prefix === 'CK') {
        existingCount = outgoingRecords.filter(r => r.orderNo.includes(dateStr)).length;
    }
    
    const seq = String(existingCount + 1).padStart(2, '0');
    return `${prefix}${dateStr}-${seq}`;
}

// 更新仪表盘
function updateDashboard() {
    document.getElementById('total-products').textContent = products.length;
    document.getElementById('total-stock').textContent = products.reduce((sum, p) => sum + p.stock, 0);
    
    const alertCount = products.filter(p => p.stock <= p.minStock).length;
    document.getElementById('alert-count').textContent = alertCount;
    
    const expiredBatches = batchRecords.filter(b => {
        if (!b.expiryDate) return false;
        const today = new Date();
        const expiry = new Date(b.expiryDate);
        return expiry <= today;
    });
    document.getElementById('expiry-count').textContent = expiredBatches.length;

    // 最近进货记录
    const recentIncoming = document.getElementById('recent-incoming');
    const latestIncoming = incomingRecords.slice(-5).reverse();
    if (latestIncoming.length === 0) {
        recentIncoming.innerHTML = '<p style="color: #999;">暂无进货记录</p>';
    } else {
        recentIncoming.innerHTML = latestIncoming.map(record => `
            <div class="record-item">
                <p><strong>${record.productName}</strong> 入库 ${record.quantity} ${record.unit}</p>
                <p style="font-size: 12px; margin-top: 5px;">${record.date}</p>
            </div>
        `).join('');
    }

    // 最近销售记录
    const recentOutgoing = document.getElementById('recent-outgoing');
    const latestOutgoing = outgoingRecords.slice(-5).reverse();
    if (latestOutgoing.length === 0) {
        recentOutgoing.innerHTML = '<p style="color: #999;">暂无销售记录</p>';
    } else {
        recentOutgoing.innerHTML = latestOutgoing.map(record => `
            <div class="record-item">
                <p><strong>${record.productName}</strong> 出库 ${record.quantity} ${record.unit}</p>
                <p style="font-size: 12px; margin-top: 5px;">${record.date}</p>
            </div>
        `).join('');
    }
}

// ========== 商品管理相关函数 ==========

function openProductModal(productId = null) {
    currentEditProductId = productId;
    const modal = document.getElementById('product-modal');
    const title = document.getElementById('product-modal-title');
    const form = document.getElementById('product-form');
    
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            title.textContent = '编辑商品';
            document.getElementById('product-code').value = product.code;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-category').value = product.category;
            document.getElementById('product-spec').value = product.spec || '';
            document.getElementById('product-unit').value = product.unit;
            document.getElementById('product-cost').value = product.cost || 0;
            document.getElementById('product-price').value = product.price || 0;
            document.getElementById('product-brand').value = product.brand || '';
            document.getElementById('product-origin').value = product.origin || '';
        }
    } else {
        title.textContent = '新增商品';
        form.reset();
    }
    
    modal.style.display = 'block';
}

function saveProduct(event) {
    event.preventDefault();
    
    const code = document.getElementById('product-code').value.trim();
    const name = document.getElementById('product-name').value.trim();
    const category = document.getElementById('product-category').value.trim();
    const spec = document.getElementById('product-spec').value.trim();
    const unit = document.getElementById('product-unit').value.trim();
    const cost = parseFloat(document.getElementById('product-cost').value) || 0;
    const price = parseFloat(document.getElementById('product-price').value) || 0;

    if (!code || !name || !category || !unit) {
        alert('请填写必填字段！');
        return;
    }

    if (currentEditProductId) {
        const existingProduct = products.find(p => p.code === code && p.id !== currentEditProductId);
        if (existingProduct) {
            alert('商品编码已存在！');
            return;
        }
        
        const productIndex = products.findIndex(p => p.id === currentEditProductId);
        if (productIndex !== -1) {
            products[productIndex] = {
                ...products[productIndex],
                code,
                name,
                category,
                spec,
                unit,
                cost,
                price,
                brand: document.getElementById('product-brand').value || '',
                origin: document.getElementById('product-origin').value || ''
            };
        }
    } else {
        const existingProduct = products.find(p => p.code === code);
        if (existingProduct) {
            alert('商品编码已存在！');
            return;
        }
        
        products.push({
            id: generateId(),
            code,
            name,
            category,
            spec,
            stock: 0,
            minStock: 10,
            unit,
            cost,
            price,
            brand: document.getElementById('product-brand').value || '',
            origin: document.getElementById('product-origin').value || '',
            createdAt: new Date().toISOString()
        });
    }

    saveData();
    closeModal('product-modal');
    renderProductList();
    renderInventoryList();
    updateDashboard();
    updateCategoryFilter();
    alert(currentEditProductId ? '商品更新成功！' : '商品添加成功！');
}

function deleteProduct(productId) {
    if (!confirm('确定要删除这个商品吗？')) return;
    
    products = products.filter(p => p.id !== productId);
    saveData();
    renderProductList();
    renderInventoryList();
    updateDashboard();
    updateCategoryFilter();
    alert('商品删除成功！');
}

function renderProductList() {
    const tbody = document.getElementById('product-list');
    const codeSearch = document.getElementById('product-search-code')?.value?.toLowerCase() || '';
    const nameSearch = document.getElementById('product-search-name')?.value?.toLowerCase() || '';
    
    let filteredProducts = [...products];
    
    if (codeSearch) {
        filteredProducts = filteredProducts.filter(p => 
            p.code.toLowerCase().includes(codeSearch)
        );
    }
    
    if (nameSearch) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(nameSearch)
        );
    }

    if (filteredProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #999;">暂无商品数据</td></tr>';
        return;
    }

    tbody.innerHTML = filteredProducts.map(product => {
        let statusClass = 'status-normal';
        let statusText = '正常';
        
        if (product.stock === 0) {
            statusClass = 'status-danger';
            statusText = '缺货';
        } else if (product.stock <= product.minStock) {
            statusClass = 'status-warning';
            statusText = '库存不足';
        }

        return `
            <tr>
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.spec || '-'}</td>
                <td>${product.brand || '-'}</td>
                <td>${product.origin || '-'}</td>
                <td>${product.unit}</td>
                <td>${product.createdAt ? product.createdAt.split('T')[0] : '-'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-small btn-warning" onclick="openProductModal('${product.id}')">修改</button>
                    <button class="btn btn-small btn-danger" onclick="deleteProduct('${product.id}')">删除</button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterProducts() {
    renderProductList();
}

// 下载商品模板
function downloadProductTemplate() {
    const template = [
        {
            '商品编码': 'P001',
            '商品名称': '示例商品',
            '分类': '食品',
            '规格': '500g',
            '品牌名称': '示例品牌',
            '产地': '中国',
            '单位': '袋',
            '参考进价': '10.00',
            '参考售价': '15.00'
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商品模板');
    XLSX.writeFile(wb, '商品导入模板.xlsx');
}

// 批量导入商品
function importProducts() {
    currentImportType = 'products';
    document.getElementById('import-file-input').click();
}

// 导出商品
function exportProducts() {
    if (products.length === 0) {
        alert('暂无商品数据可导出');
        return;
    }
    
    const exportData = products.map(p => ({
        '商品编码': p.code,
        '商品名称': p.name,
        '分类': p.category,
        '规格': p.spec || '',
        '品牌名称': p.brand || '',
        '产地': p.origin || '',
        '当前库存': p.stock,
        '单位': p.unit,
        '参考进价': p.cost || 0,
        '参考售价': p.price || 0,
        '创建时间': p.createdAt ? p.createdAt.split('T')[0] : ''
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商品列表');
    XLSX.writeFile(wb, `商品列表_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ========== 进货入库相关函数 ==========

function openIncomingModal() {
    updateProductSelect('incoming-product');
    document.getElementById('incoming-form').reset();
    setDefaultDates();
    document.getElementById('incoming-modal').style.display = 'block';
}

function updateIncomingProductInfo() {
    const productId = document.getElementById('incoming-product').value;
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            // 填写生产日期为今天
            document.getElementById('incoming-production-date').value = new Date().toISOString().split('T')[0];
        }
    }
}

// 计算有效期
function calculateExpiryDate() {
    const productionDate = document.getElementById('incoming-production-date').value;
    const shelfLife = parseInt(document.getElementById('incoming-shelf-life').value);
    
    if (productionDate && shelfLife) {
        const prodDate = new Date(productionDate);
        const expiryDate = new Date(prodDate);
        expiryDate.setDate(expiryDate.getDate() + shelfLife);
        document.getElementById('incoming-expiry-date').value = expiryDate.toISOString().split('T')[0];
    }
}

// 监听生产日期变化
document.addEventListener('DOMContentLoaded', function() {
    const productionDateInput = document.getElementById('incoming-production-date');
    if (productionDateInput) {
        productionDateInput.addEventListener('change', calculateExpiryDate);
    }
});

function saveIncoming(event) {
    event.preventDefault();
    
    const productId = document.getElementById('incoming-product').value;
    const quantity = parseInt(document.getElementById('incoming-quantity').value);
    const date = document.getElementById('incoming-date').value;
    const productionDate = document.getElementById('incoming-production-date').value;
    const shelfLife = parseInt(document.getElementById('incoming-shelf-life').value);
    const expiryDate = document.getElementById('incoming-expiry-date').value;
    const remark = document.getElementById('incoming-remark').value.trim();

    if (!productId) {
        alert('请选择商品！');
        return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) {
        alert('商品不存在！');
        return;
    }

    product.stock += quantity;

    const orderNo = generateOrderNo('RK');
    const record = {
        id: generateId(),
        orderNo,
        productId,
        productCode: product.code,
        productName: product.name,
        quantity,
        unit: product.unit,
        date,
        productionDate,
        shelfLife,
        expiryDate,
        batch: orderNo, // 使用入库单号作为批次号
        remark,
        createdAt: new Date().toISOString()
    };

    incomingRecords.push(record);

    batchRecords.push({
        id: generateId(),
        productId,
        productName: product.name,
        orderNo, // 保存入库单号
        batch: orderNo, // 使用入库单号作为批次号
        quantity,
        productionDate,
        expiryDate,
        shelfLife,
        incomingId: record.id,
        createdAt: new Date().toISOString()
    });

    saveData();
    closeModal('incoming-modal');
    renderProductList();
    renderInventoryList();
    renderIncomingList();
    updateDashboard();
    alert('入库成功！');
}

function renderIncomingList() {
    const tbody = document.getElementById('incoming-list');
    const codeSearch = document.getElementById('incoming-search-code')?.value?.toLowerCase() || '';
    const nameSearch = document.getElementById('incoming-search-name')?.value?.toLowerCase() || '';
    
    let filteredRecords = [...incomingRecords];
    
    if (codeSearch) {
        filteredRecords = filteredRecords.filter(r => 
            r.productCode?.toLowerCase().includes(codeSearch)
        );
    }
    
    if (nameSearch) {
        filteredRecords = filteredRecords.filter(r => 
            r.productName.toLowerCase().includes(nameSearch)
        );
    }
    
    filteredRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    if (filteredRecords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #999;">暂无入库记录</td></tr>';
        return;
    }

    tbody.innerHTML = filteredRecords.map(record => `
        <tr>
            <td>${record.orderNo}</td>
            <td>${record.productCode || '-'}</td>
            <td>${record.productName}</td>
            <td>${record.quantity}</td>
            <td>${record.productionDate || '-'}</td>
            <td>${record.shelfLife || '-'}</td>
            <td>${record.expiryDate || '-'}</td>
            <td>${record.remark || '-'}</td>
        </tr>
    `).join('');
}

function filterIncomingRecords() {
    renderIncomingList();
}

function downloadIncomingTemplate() {
    const template = [
        {
            '商品编码': 'P001',
            '数量': '100',
            '日期': new Date().toISOString().split('T')[0],
            '生产日期': '',
            '保质期(天)': '30',
            '备注': ''
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '入库模板');
    XLSX.writeFile(wb, '进货入库模板.xlsx');
}

function importIncoming() {
    currentImportType = 'incoming';
    document.getElementById('import-file-input').click();
}

function exportIncoming() {
    if (incomingRecords.length === 0) {
        alert('暂无入库记录可导出');
        return;
    }
    
    const exportData = incomingRecords.map(r => ({
        '入库单号': r.orderNo,
        '商品编码': r.productCode || '',
        '商品名称': r.productName,
        '数量': r.quantity,
        '单位': r.unit,
        '日期': r.date,
        '生产日期': r.productionDate || '',
        '保质期(天)': r.shelfLife || '',
        '备注': r.remark || ''
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '入库记录');
    XLSX.writeFile(wb, `入库记录_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ========== 销售出库相关函数 ==========

function openOutgoingModal() {
    updateProductSelect('outgoing-product');
    document.getElementById('outgoing-form').reset();
    setDefaultDates();
    document.getElementById('outgoing-modal').style.display = 'block';
    document.getElementById('outgoing-current-stock').textContent = '0';
}

function updateOutgoingProductInfo() {
    const productId = document.getElementById('outgoing-product').value;
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            document.getElementById('outgoing-price').value = product.price || 0;
            document.getElementById('outgoing-current-stock').textContent = product.stock;
        }
    } else {
        document.getElementById('outgoing-current-stock').textContent = '0';
    }
}

function saveOutgoing(event) {
    event.preventDefault();
    
    const productId = document.getElementById('outgoing-product').value;
    const quantity = parseInt(document.getElementById('outgoing-quantity').value);
    const date = document.getElementById('outgoing-date').value;
    const channel = document.getElementById('outgoing-customer').value.trim();
    const remark = document.getElementById('outgoing-remark').value.trim();

    if (!productId) {
        alert('请选择商品！');
        return;
    }

    const product = products.find(p => p.id === productId);
    if (!product) {
        alert('商品不存在！');
        return;
    }

    if (quantity > product.stock) {
        alert('库存不足！当前库存：' + product.stock);
        return;
    }

    product.stock -= quantity;

    const orderNo = generateOrderNo('CK');
    const record = {
        id: generateId(),
        orderNo,
        productId,
        productCode: product.code,
        productName: product.name,
        quantity,
        unit: product.unit,
        date,
        channel,
        remark,
        createdAt: new Date().toISOString()
    };

    outgoingRecords.push(record);

    updateBatchStock(productId, quantity);

    saveData();
    closeModal('outgoing-modal');
    renderProductList();
    renderInventoryList();
    renderOutgoingList();
    updateDashboard();
    alert('出库成功！');
}

function updateBatchStock(productId, quantity) {
    let remaining = quantity;
    const productBatches = batchRecords
        .filter(b => b.productId === productId && b.quantity > 0)
        .sort((a, b) => new Date(a.productionDate || a.createdAt) - new Date(b.productionDate || b.createdAt));

    for (let batch of productBatches) {
        if (remaining <= 0) break;
        
        if (batch.quantity >= remaining) {
            batch.quantity -= remaining;
            remaining = 0;
        } else {
            remaining -= batch.quantity;
            batch.quantity = 0;
        }
    }
}

function renderOutgoingList() {
    const tbody = document.getElementById('outgoing-list');
    const codeSearch = document.getElementById('outgoing-search-code')?.value?.toLowerCase() || '';
    const nameSearch = document.getElementById('outgoing-search-name')?.value?.toLowerCase() || '';
    
    let filteredRecords = [...outgoingRecords];
    
    if (codeSearch) {
        filteredRecords = filteredRecords.filter(r => 
            r.productCode?.toLowerCase().includes(codeSearch)
        );
    }
    
    if (nameSearch) {
        filteredRecords = filteredRecords.filter(r => 
            r.productName.toLowerCase().includes(nameSearch)
        );
    }
    
    filteredRecords.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    if (filteredRecords.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #999;">暂无出库记录</td></tr>';
        return;
    }

    tbody.innerHTML = filteredRecords.map(record => `
        <tr>
            <td>${record.orderNo}</td>
            <td>${record.productCode || '-'}</td>
            <td>${record.productName}</td>
            <td>${record.quantity}</td>
            <td>${record.channel || '-'}</td>
            <td>${record.remark || '-'}</td>
        </tr>
    `).join('');
}

function filterOutgoingRecords() {
    renderOutgoingList();
}

function downloadOutgoingTemplate() {
    const template = [
        {
            '商品编码': 'P001',
            '数量': '50',
            '单价': '15.00',
            '日期': new Date().toISOString().split('T')[0],
            '客户': '',
            '备注': ''
        }
    ];
    
    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '出库模板');
    XLSX.writeFile(wb, '销售出库模板.xlsx');
}

function importOutgoing() {
    currentImportType = 'outgoing';
    document.getElementById('import-file-input').click();
}

function exportOutgoing() {
    if (outgoingRecords.length === 0) {
        alert('暂无出库记录可导出');
        return;
    }
    
    const exportData = outgoingRecords.map(r => ({
        '出库单号': r.orderNo,
        '商品编码': r.productCode || '',
        '商品名称': r.productName,
        '数量': r.quantity,
        '单位': r.unit,
        '日期': r.date,
        '渠道': r.channel || '',
        '备注': r.remark || ''
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '出库记录');
    XLSX.writeFile(wb, `出库记录_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ========== 文件导入处理 ==========

function handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);
            
            if (!jsonData || jsonData.length === 0) {
                alert('文件为空或格式不正确！');
                return;
            }
            
            switch(currentImportType) {
                case 'products':
                    importProductsData(jsonData);
                    break;
                case 'incoming':
                    importIncomingData(jsonData);
                    break;
                case 'outgoing':
                    importOutgoingData(jsonData);
                    break;
            }
        } catch (error) {
            alert('导入失败：' + error.message);
        }
    };
    
    reader.readAsArrayBuffer(file);
    event.target.value = '';
}

function importProductsData(data) {
    let successCount = 0;
    let errorCount = 0;
    
    data.forEach(row => {
        try {
            const code = row['商品编码'] || row['编码'];
            const name = row['商品名称'] || row['名称'];
            
            if (!code || !name) {
                errorCount++;
                return;
            }
            
            const existing = products.find(p => p.code === code);
            if (existing) {
                errorCount++;
                return;
            }
            
            products.push({
                id: generateId(),
                code: code.trim(),
                name: name.trim(),
                category: row['分类'] || '未分类',
                spec: row['规格'] || '',
                stock: parseInt(row['初始库存'] || row['库存'] || 0),
                minStock: parseInt(row['最小库存'] || 10),
                unit: row['单位'] || '件',
                cost: parseFloat(row['参考进价'] || row['进价'] || 0),
                price: parseFloat(row['参考售价'] || row['售价'] || 0),
                brand: row['品牌名称'] || '',
                origin: row['产地'] || '',
                createdAt: new Date().toISOString()
            });
            
            successCount++;
        } catch (e) {
            errorCount++;
        }
    });
    
    saveData();
    renderProductList();
    renderInventoryList();
    updateDashboard();
    updateCategoryFilter();
    alert(`导入完成！成功：${successCount}条，失败：${errorCount}条`);
}

function importIncomingData(data) {
    let successCount = 0;
    let errorCount = 0;
    
    data.forEach(row => {
        try {
            const code = row['商品编码'] || row['编码'];
            const product = products.find(p => p.code === code);
            
            if (!product) {
                errorCount++;
                return;
            }
            
            const quantity = parseInt(row['数量']);
            const price = parseFloat(row['单价']);
            
            product.stock += quantity;
            
            incomingRecords.push({
                id: generateId(),
                orderNo: generateOrderNo('RK'),
                productId: product.id,
                productCode: product.code,
                productName: product.name,
                quantity,
                unit: product.unit,
                price,
                totalAmount: quantity * price,
                date: row['日期'] || new Date().toISOString().split('T')[0],
                productionDate: row['生产日期'] || '',
                expiryDate: row['有效期至'] || '',
                batch: row['批次号'] || '',
                remark: row['备注'] || '',
                createdAt: new Date().toISOString()
            });
            
            successCount++;
        } catch (e) {
            errorCount++;
        }
    });
    
    saveData();
    renderProductList();
    renderInventoryList();
    renderIncomingList();
    updateDashboard();
    alert(`导入完成！成功：${successCount}条，失败：${errorCount}条`);
}

function importOutgoingData(data) {
    let successCount = 0;
    let errorCount = 0;
    
    data.forEach(row => {
        try {
            const code = row['商品编码'] || row['编码'];
            const product = products.find(p => p.code === code);
            
            if (!product) {
                errorCount++;
                return;
            }
            
            const quantity = parseInt(row['数量']);
            const price = parseFloat(row['单价']);
            
            if (quantity > product.stock) {
                errorCount++;
                return;
            }
            
            product.stock -= quantity;
            
            outgoingRecords.push({
                id: generateId(),
                orderNo: generateOrderNo('CK'),
                productId: product.id,
                productCode: product.code,
                productName: product.name,
                quantity,
                unit: product.unit,
                price,
                totalAmount: quantity * price,
                date: row['日期'] || new Date().toISOString().split('T')[0],
                customer: row['客户'] || '',
                remark: row['备注'] || '',
                createdAt: new Date().toISOString()
            });
            
            successCount++;
        } catch (e) {
            errorCount++;
        }
    });
    
    saveData();
    renderProductList();
    renderInventoryList();
    renderOutgoingList();
    updateDashboard();
    alert(`导入完成！成功：${successCount}条，失败：${errorCount}条`);
}

// ========== 库存查询相关函数 ==========

function renderInventoryList() {
    const tbody = document.getElementById('inventory-list');
    const codeSearch = document.getElementById('inventory-search-code')?.value?.toLowerCase() || '';
    const nameSearch = document.getElementById('inventory-search-name')?.value?.toLowerCase() || '';
    const categoryFilter = document.getElementById('inventory-category-filter')?.value || '';
    
    let filteredProducts = [...products];
    
    if (codeSearch) {
        filteredProducts = filteredProducts.filter(p => 
            p.code.toLowerCase().includes(codeSearch)
        );
    }
    
    if (nameSearch) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(nameSearch)
        );
    }
    
    if (categoryFilter) {
        filteredProducts = filteredProducts.filter(p => p.category === categoryFilter);
    }

    if (filteredProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #999;">暂无库存数据</td></tr>';
        return;
    }

    tbody.innerHTML = filteredProducts.map(product => {
        let statusClass = 'status-normal';
        let statusText = '正常';
        
        if (product.stock === 0) {
            statusClass = 'status-danger';
            statusText = '缺货';
        } else if (product.stock <= product.minStock) {
            statusClass = 'status-warning';
            statusText = '库存不足';
        }

        return `
            <tr>
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.stock}</td>
                <td>${product.unit}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    }).join('');
}

function filterInventory() {
    renderInventoryList();
}

function switchInventoryTab(tab) {
    document.querySelectorAll('.inventory-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    if (tab === 'all') {
        document.getElementById('inventory-all-content').style.display = 'block';
        document.getElementById('inventory-alert-content').style.display = 'none';
    } else {
        document.getElementById('inventory-all-content').style.display = 'none';
        document.getElementById('inventory-alert-content').style.display = 'block';
        renderAlertList();
    }
}

function updateCategoryFilter() {
    const select = document.getElementById('inventory-category-filter');
    if (!select) return;
    
    const categories = [...new Set(products.map(p => p.category))].sort();
    select.innerHTML = '<option value="">全部分类</option>';
    categories.forEach(cat => {
        select.innerHTML += `<option value="${cat}">${cat}</option>`;
    });
}

function exportInventory() {
    if (products.length === 0) {
        alert('暂无库存数据可导出');
        return;
    }
    
    const exportData = products.map(p => ({
        '商品编码': p.code,
        '商品名称': p.name,
        '分类': p.category,
        '当前库存': p.stock,
        '单位': p.unit,
        '状态': p.stock === 0 ? '缺货' : p.stock <= p.minStock ? '库存不足' : '正常'
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '库存列表');
    XLSX.writeFile(wb, `库存列表_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ========== 库存预警相关函数 ==========

function filterAlerts(filter) {
    currentAlertFilter = filter;
    
    document.querySelectorAll('#inventory-alert-content .btn-secondary').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    renderAlertList();
}

function renderAlertList() {
    const tbody = document.getElementById('alert-list');
    
    let alertProducts = products.filter(p => p.stock <= p.minStock);
    
    if (currentAlertFilter === 'low') {
        alertProducts = alertProducts.filter(p => p.stock > 0);
    } else if (currentAlertFilter === 'zero') {
        alertProducts = alertProducts.filter(p => p.stock === 0);
    }

    if (alertProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #999;">暂无预警商品</td></tr>';
        return;
    }

    tbody.innerHTML = alertProducts.map(product => {
        const alertType = product.stock === 0 ? '零库存' : '库存不足';
        const suggestOrder = Math.max(product.minStock * 2 - product.stock, 0);
        
        return `
            <tr>
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td><span class="status-badge status-danger">${product.stock}</span></td>
                <td>${product.minStock}</td>
                <td><span class="status-badge status-danger">${alertType}</span></td>
                <td>${suggestOrder} ${product.unit}</td>
            </tr>
        `;
    }).join('');
}

// ========== 效期管理相关函数 ==========

function filterExpiry(filter) {
    currentExpiryFilter = filter;
    
    document.querySelectorAll('#expiry .btn-secondary').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    renderExpiryList();
}

function renderExpiryList() {
    const tbody = document.getElementById('expiry-list');
    const orderNoSearch = document.getElementById('expiry-search-code')?.value?.toLowerCase() || '';
    const nameSearch = document.getElementById('expiry-search-name')?.value?.toLowerCase() || '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let filteredBatches = batchRecords.filter(b => b.expiryDate && b.quantity > 0);
    
    if (orderNoSearch) {
        filteredBatches = filteredBatches.filter(b => 
            b.orderNo && b.orderNo.toLowerCase().includes(orderNoSearch)
        );
    }
    
    if (nameSearch) {
        filteredBatches = filteredBatches.filter(b => 
            b.productName.toLowerCase().includes(nameSearch)
        );
    }
    
    if (currentExpiryFilter !== 'all') {
        filteredBatches = filteredBatches.filter(b => {
            const expiryDate = new Date(b.expiryDate);
            const daysDiff = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
            
            if (currentExpiryFilter === 'expired') {
                return daysDiff <= 0;
            } else if (currentExpiryFilter === 'near') {
                return daysDiff > 0 && daysDiff <= 30;
            } else if (currentExpiryFilter === 'normal') {
                return daysDiff > 30;
            }
            return true;
        });
    }

    if (filteredBatches.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #999;">暂无批次数据</td></tr>';
        return;
    }

    filteredBatches.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

    tbody.innerHTML = filteredBatches.map(batch => {
        const product = products.find(p => p.id === batch.productId);
        const expiryDate = new Date(batch.expiryDate);
        const daysDiff = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        let statusClass = 'status-normal';
        let statusText = '正常';
        
        if (daysDiff <= 0) {
            statusClass = 'status-danger';
            statusText = '已过期';
        } else if (daysDiff <= 30) {
            statusClass = 'status-warning';
            statusText = '临期';
        }

        return `
            <tr>
                <td>${batch.orderNo || '-'}</td>
                <td>${product?.code || '-'}</td>
                <td>${batch.productName}</td>
                <td>${batch.quantity}</td>
                <td>${batch.productionDate || '-'}</td>
                <td>${batch.expiryDate}</td>
                <td>${daysDiff > 0 ? daysDiff + '天' : '已过期'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-small btn-danger" onclick="discardBatch('${batch.id}')">报废</button>
                </td>
            </tr>
        `;
    }).join('');
}

function discardBatch(batchId) {
    if (!confirm('确定要报废这个批次吗？')) return;
    
    const batchIndex = batchRecords.findIndex(b => b.id === batchId);
    if (batchIndex !== -1) {
        const batch = batchRecords[batchIndex];
        const product = products.find(p => p.id === batch.productId);
        
        if (product) {
            product.stock = Math.max(0, product.stock - batch.quantity);
        }
        
        batchRecords.splice(batchIndex, 1);
        
        saveData();
        renderProductList();
        renderInventoryList();
        renderExpiryList();
        updateDashboard();
        alert('批次已报废！');
    }
}

function filterExpiryList() {
    renderExpiryList();
}

function exportExpiry() {
    if (batchRecords.length === 0) {
        alert('暂无效期数据可导出');
        return;
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const exportData = batchRecords.map(b => {
        const product = products.find(p => p.id === b.productId);
        const expiryDate = new Date(b.expiryDate);
        const daysDiff = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
        
        return {
            '商品编码': product?.code || '',
            '商品名称': b.productName,
            '批次号': b.batch,
            '生产日期': b.productionDate || '',
            '有效期至': b.expiryDate,
            '剩余天数': daysDiff > 0 ? daysDiff + '天' : '已过期',
            '数量': b.quantity
        };
    });
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '效期管理');
    XLSX.writeFile(wb, `效期管理_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ========== 账号管理相关函数 ==========

function openAccountModal(accountId = null) {
    const modal = document.getElementById('account-modal');
    const title = document.getElementById('account-modal-title');
    const form = document.getElementById('account-form');
    
    title.textContent = '新增账号';
    form.reset();
    modal.style.display = 'block';
}

function saveAccount(event) {
    event.preventDefault();
    
    const username = document.getElementById('account-username').value.trim();
    const password = document.getElementById('account-password').value;
    const role = document.getElementById('account-role').value;

    const existing = accounts.find(a => a.username === username);
    if (existing) {
        alert('用户名已存在！');
        return;
    }

    accounts.push({
        id: generateId(),
        username,
        password,
        role,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
        status: 'active'
    });

    saveData();
    closeModal('account-modal');
    renderAccountList();
    alert('账号创建成功！');
}

function deleteAccount(accountId) {
    const account = accounts.find(a => a.id === accountId);
    if (account && account.username === 'admin') {
        alert('不能删除超级管理员账号！');
        return;
    }
    
    if (!confirm('确定要删除这个账号吗？')) return;
    
    accounts = accounts.filter(a => a.id !== accountId);
    saveData();
    renderAccountList();
    alert('账号删除成功！');
}

function toggleAccountStatus(accountId) {
    const account = accounts.find(a => a.id === accountId);
    if (account && account.username === 'admin') {
        alert('不能禁用超级管理员账号！');
        return;
    }
    
    account.status = account.status === 'active' ? 'inactive' : 'active';
    account.lastModified = new Date().toISOString();
    saveData();
    renderAccountList();
    alert('账号状态已更新！');
}

function renderAccountList() {
    const tbody = document.getElementById('account-list');
    
    // 添加超级管理员账号到列表
    const allAccounts = [
        {
            id: 'admin',
            username: 'admin',
            role: 'admin',
            createdAt: '系统默认',
            lastModified: '系统默认',
            status: 'active',
            isDefault: true
        },
        ...accounts
    ];

    if (allAccounts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #999;">暂无账号</td></tr>';
        return;
    }

    tbody.innerHTML = allAccounts.map(account => {
        const roleText = account.role === 'admin' ? '管理员' : '普通用户';
        const statusText = account.status === 'active' ? '正常' : '禁用';
        const statusClass = account.status === 'active' ? 'status-normal' : 'status-danger';
        
        return `
            <tr>
                <td>${account.username}</td>
                <td>${account.createdAt}</td>
                <td>${account.lastModified}</td>
                <td>${roleText}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>
                    ${!account.isDefault ? `
                        <button class="btn btn-small btn-warning" onclick="toggleAccountStatus('${account.id}')">
                            ${account.status === 'active' ? '禁用' : '启用'}
                        </button>
                        <button class="btn btn-small btn-danger" onclick="deleteAccount('${account.id}')">删除</button>
                    ` : '<span style="color: #999;">系统账号</span>'}
                </td>
            </tr>
        `;
    }).join('');
}

// ========== 通用函数 ==========

function updateProductSelect(selectId) {
    const select = document.getElementById(selectId);
    select.innerHTML = '<option value="">请选择商品</option>';
    
    products.forEach(product => {
        select.innerHTML += `<option value="${product.id}">${product.code} - ${product.name}</option>`;
    });
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
    currentEditProductId = null;
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        currentEditProductId = null;
    }
}
