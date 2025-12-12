import React, { useState, useEffect } from 'react';
import { Modal, Input, Button } from '@arco-design/web-react';

const TitleModal = ({ isOpen, onClose, onConfirm, initialTitle = '' }) => {
    const [title, setTitle] = useState(initialTitle);

    useEffect(() => {
        if (isOpen) {
            setTitle(initialTitle);
        }
    }, [isOpen, initialTitle]);

    const handleConfirm = () => {
        onConfirm(title);
        onClose();
    };

    return (
        <Modal
            visible={isOpen}
            onCancel={onClose}
            title={
                <div className="text-center font-bold">
                    设置表格标题
                </div>
            }
            footer={
                <div className="flex justify-end gap-2">
                    <Button onClick={onClose}>取消</Button>
                    <Button type="primary" onClick={handleConfirm}>
                        确定
                    </Button>
                </div>
            }
            wrapClassName="title-modal"
            style={{ width: '90%', maxWidth: '360px' }}
            unmountOnExit
        >
            <div className="py-4">
                <Input
                    placeholder="请输入表格标题"
                    value={title}
                    onChange={setTitle}
                    maxLength={50}
                    allowClear
                />
                <div className="mt-2 text-xs text-gray-500">
                    导出时标题将自动合并所有有数据的列并居中显示
                </div>
            </div>
        </Modal>
    );
};

export default TitleModal;
