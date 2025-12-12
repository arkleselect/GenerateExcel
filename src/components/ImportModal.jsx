import React, { useEffect, useRef } from 'react';
import { Modal } from '@arco-design/web-react';
import { IconWechat, IconDesktop } from '@arco-design/web-react/icon';

const ImportModal = ({ isOpen, onClose, onSelect }) => {
    const isBackRef = useRef(false);

    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (isOpen) {
            // Push a new history state when modal opens
            window.history.pushState(null, '', window.location.href);
            isBackRef.current = false;

            const handlePopState = () => {
                isBackRef.current = true;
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
    }, [isOpen]); // Only depend on isOpen

    return (
        <Modal
            visible={isOpen}
            onCancel={onClose}
            footer={null}
            title={
                <div className="text-center font-bold">
                    选择导入方式
                </div>
            }
            wrapClassName="import-modal"
            style={{ width: '90%', maxWidth: '360px' }}
            unmountOnExit
            alignCenter={true}
        >
            <div className="flex flex-col items-center space-y-6 py-4 px-4">
                <div className="grid grid-cols-2 gap-4 w-full">
                    <button
                        onClick={() => onSelect('local')}
                        className="flex flex-col items-center justify-center space-y-2 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors border border-gray-100"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl shadow-sm">
                            <IconDesktop />
                        </div>
                        <span className="text-sm text-gray-700">从本地导入</span>
                    </button>

                    <button
                        onClick={() => onSelect('wechat')}
                        className="flex flex-col items-center justify-center space-y-2 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-colors border border-gray-100"
                    >
                        <div className="w-12 h-12 rounded-full bg-[#07C160] flex items-center justify-center text-white text-2xl shadow-sm">
                            <IconWechat />
                        </div>
                        <span className="text-sm text-gray-700">从微信导入</span>
                    </button>
                </div>

                <div className="text-xs text-gray-400 text-center px-2">
                    支持导入 .xlsx, .xls 格式文件
                </div>
            </div>
        </Modal>
    );
};

export default ImportModal;
