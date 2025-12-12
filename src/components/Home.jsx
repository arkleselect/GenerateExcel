import React, { useState, useEffect, useRef } from 'react';
import { Card, Button, List, Typography, Message, Modal } from '@arco-design/web-react';
import { IconApps, IconFile, IconImport, IconClockCircle } from '@arco-design/web-react/icon';
import * as XLSX from 'xlsx';
import { App as CapacitorApp } from '@capacitor/app';
import ImportModal from './ImportModal';

const { Title, Text } = Typography;

const Home = ({ onNavigate, setIsModalOpen }) => {
    const fileInputRef = useRef(null);
    const [recentFiles, setRecentFiles] = useState([]);
    const [showImportModal, setShowImportModal] = useState(false);

    // Sync modal state with App
    useEffect(() => {
        setIsModalOpen(showImportModal);
    }, [showImportModal, setIsModalOpen]);

    useEffect(() => {
        const saved = localStorage.getItem('recentExcelFiles');
        if (saved) {
            try {
                setRecentFiles(JSON.parse(saved));
            } catch (e) { console.error(e); }
        }
    }, []);

    const addToRecent = (fileName, data) => {
        const newItem = { name: fileName, date: new Date().toISOString(), data };
        setRecentFiles(prev => {
            const filtered = prev.filter(f => f.name !== fileName);
            const updated = [newItem, ...filtered].slice(0, 10);
            localStorage.setItem('recentExcelFiles', JSON.stringify(updated));
            return updated;
        });
    };

    const handleImportClick = () => {
        setShowImportModal(true);
    };

    const handleImportSelect = (type) => {
        setShowImportModal(false);
        setTimeout(() => {
            if (type === 'wechat') {
                Modal.confirm({
                    title: '从微信/其他应用导入',
                    content: (
                        <div className="text-gray-600">
                            <p>安卓系统不支持直接“拉取”微信文件，请使用“推送”方式：</p>
                            <ol className="list-decimal list-inside mt-3 space-y-2">
                                <li>点击下方 <strong>“打开微信”</strong></li>
                                <li><strong>长按</strong> 或打开您的表格文件</li>
                                <li>选择 <strong>“用其他应用打开”</strong> (Open With)</li>
                                <li>在应用列表中选择 <strong>Excel 生成器</strong></li>
                            </ol>
                        </div>
                    ),
                    okText: '打开微信',
                    cancelText: '取消',
                    onOk: async () => {
                        try {
                            const canOpen = await CapacitorApp.openUrl({ url: 'weixin://' });
                        } catch (e) {
                            Message.error('无法打开微信，请手动打开');
                        }
                    }
                });
            } else {
                // Local import - Trigger file picker
                fileInputRef.current?.click();
            }
        }, 300);
    };

    const handleFileChange = (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        // Process all selected files
        Array.from(files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const bstr = evt.target.result;
                    const wb = XLSX.read(bstr, { type: 'binary' });
                    const wsname = wb.SheetNames[0];
                    const ws = wb.Sheets[wsname];

                    const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

                    const gridData = data.map(row => {
                        return row.map(cell => ({ v: cell, s: {} }));
                    });

                    addToRecent(file.name, gridData);
                    onNavigate('grid', { initialData: gridData, fileName: file.name });
                    Message.success(`成功导入: ${file.name}`);
                } catch (error) {
                    Message.error('文件解析失败');
                }
            };
            reader.readAsBinaryString(file);
        });
        e.target.value = '';
    };

    const openRecent = (file) => {
        addToRecent(file.name, file.data);
        onNavigate('grid', { initialData: file.data, fileName: file.name });
    };

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            {/* App Header specific to Home */}
            <div className="bg-white px-6 py-6 border-b border-gray-100 sticky top-0 z-10">
                <Title heading={3} className="!m-0">Excel 生成器</Title>
                <Text type="secondary" className="text-xs mt-1 block">随时随地创建表格</Text>
            </div>

            <div className="flex-1 p-4 overflow-y-auto w-full">
                {/* Mode Selection Cards */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 active:scale-95 transition-transform cursor-pointer flex flex-col items-center justify-center h-32"
                        onClick={() => onNavigate('grid')}
                    >
                        <div className="bg-indigo-50 p-3 rounded-full mb-2">
                            <IconApps style={{ fontSize: 32, color: '#165DFF' }} />
                        </div>
                        <span className="font-bold text-gray-800 text-base">表格模式</span>
                    </div>

                    <div
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 active:scale-95 transition-transform cursor-pointer flex flex-col items-center justify-center h-32"
                        onClick={() => onNavigate('selection')}
                    >
                        <div className="bg-green-50 p-3 rounded-full mb-2">
                            <IconFile style={{ fontSize: 32, color: '#00B42A' }} />
                        </div>
                        <span className="font-bold text-gray-800 text-base">填表模式</span>
                    </div>
                </div>

                {/* Recent Files Section */}
                <div className="w-full">
                    <div className="flex justify-between items-center mb-4 px-1">
                        <Title heading={5} className="!m-0 flex items-center text-gray-800">
                            <IconClockCircle className="mr-2" />
                            最近打开
                        </Title>
                        <Button type="text" size="small" icon={<IconImport />} onClick={handleImportClick}>
                            导入
                        </Button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept=".xlsx, .xls"
                            className="hidden"
                            multiple
                        />
                    </div>

                    <ImportModal
                        isOpen={showImportModal}
                        onClose={() => setShowImportModal(false)}
                        onSelect={handleImportSelect}
                    />

                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <List
                            dataSource={recentFiles}
                            border={false}
                            noDataElement={<div className="p-8 text-center text-gray-400 text-sm">暂无记录</div>}
                            render={(file, idx) => (
                                <List.Item
                                    key={idx}
                                    actionLayout="vertical"
                                    className="cursor-pointer active:bg-gray-50 transition-colors !p-4 border-b border-gray-50 last:border-0"
                                    onClick={() => openRecent(file)}
                                    avatar={
                                        <div className="bg-green-100 w-10 h-10 rounded-lg flex items-center justify-center text-green-600 mr-4 shrink-0">
                                            <IconFile style={{ fontSize: 20 }} />
                                        </div>
                                    }
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium text-gray-900 truncate text-base mb-1">{file.name}</div>
                                        <div className="text-xs text-gray-400">
                                            {new Date(file.date).toLocaleString()}
                                        </div>
                                    </div>
                                </List.Item>
                            )}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
