import React, { useState, useEffect } from 'react';
import { Modal, Message, Input } from '@arco-design/web-react';
import { IconWechat, IconDownload } from '@arco-design/web-react/icon';

const ExportModal = ({ isOpen, onClose, defaultFileName, onShare }) => {
    const [fileName, setFileName] = useState('');
    const isBackRef = React.useRef(false);
    const inputRef = React.useRef(null);

    // Keep latest onClose in a ref to avoid effect re-runs
    const onCloseRef = React.useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    // Effect 1: Handle History (Only runs when isOpen changes)
    useEffect(() => {
        if (isOpen) {
            // Push a new history state when modal opens
            window.history.pushState(null, '', window.location.href);
            isBackRef.current = false;

            const handlePopState = () => {
                isBackRef.current = true;
                // Use ref to call latest onClose without dragging it into dependencies
                if (onCloseRef.current) onCloseRef.current();
            };

            window.addEventListener('popstate', handlePopState);

            return () => {
                window.removeEventListener('popstate', handlePopState);
                // If closed by UI (not back button), go back to clean up history
                if (!isBackRef.current) {
                    window.history.back();
                }
            };
        }
    }, [isOpen]); // Only depend on isOpen!

    // Effect 2: Handle Default Filename (Runs when defaultFileName or isOpen changes)
    useEffect(() => {
        if (isOpen) {
            const name = defaultFileName ? defaultFileName.replace('.xlsx', '') : `Excel_${new Date().toISOString().slice(0, 10)}`;
            setFileName(name);
        }
    }, [isOpen, defaultFileName]);

    // Force focus on open
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => {
                inputRef.current.focus();
            }, 300); // 300ms delay to ensure modal animation is done and keyboard pops up on mobile
        }
    }, [isOpen]);

    const handleShare = (mode) => {
        if (!fileName.trim()) {
            Message.error('文件名不能为空');
            return;
        }
        let finalName = fileName.trim();
        if (!finalName.endsWith('.xlsx')) {
            finalName += '.xlsx';
        }
        onShare(finalName, mode);
    };

    return (
        <Modal
            visible={isOpen}
            onCancel={onClose}
            footer={null}
            title={
                <div className="text-center font-bold">
                    选择导出方式
                </div>
            }
            wrapClassName="export-modal"
            style={{ width: '90%', maxWidth: '360px' }}
            unmountOnExit
            alignCenter={true}
        >
            <div className="flex flex-col items-center space-y-6 py-4">
                <div className="w-full px-4">
                    <div className="mb-2 text-gray-500 text-sm">文件名</div>
                    <Input
                        value={fileName}
                        onChange={setFileName}
                        placeholder="请输入文件名"
                        suffix=".xlsx"
                        ref={inputRef}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4 w-full px-4">
                    <button
                        onClick={() => handleShare('save')}
                        className="flex flex-col items-center justify-center space-y-2 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors border border-gray-100"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl shadow-sm">
                            <IconDownload />
                        </div>
                        <span className="text-sm text-gray-700">保存到本地</span>
                    </button>

                    <button
                        onClick={() => handleShare('share')}
                        className="flex flex-col items-center justify-center space-y-2 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors border border-gray-100"
                    >
                        <div className="w-12 h-12 rounded-full bg-[#07C160] flex items-center justify-center text-white text-2xl shadow-sm">
                            <IconWechat />
                        </div>
                        <span className="text-sm text-gray-700">微信分享</span>
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default ExportModal;
