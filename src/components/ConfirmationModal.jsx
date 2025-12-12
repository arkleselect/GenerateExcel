import React from 'react';
import { Modal } from '@arco-design/web-react';

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
    return (
        <Modal
            title={title || '确认退出？'}
            visible={isOpen}
            onOk={onConfirm}
            onCancel={onClose}
            autoFocus={false}
            focusLock={true}
            okText='退出'
            cancelText='取消'
            okButtonProps={{ status: 'warning' }}
            alignCenter={true}
            wrapClassName="no-border-modal"
            style={{ width: '90%', maxWidth: 400 }}
        >
            <p>
                {message || '您还没有导出，退出后当前内容将丢失。'}
            </p>
        </Modal>
    );
};

export default ConfirmationModal;
