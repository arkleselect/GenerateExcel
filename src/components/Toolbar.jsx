import React from 'react';
import { Button, Tooltip, Divider } from '@arco-design/web-react';
import { IconLeft, IconExport, IconBold, IconPlus, IconMinus, IconZoomIn, IconZoomOut } from '@arco-design/web-react/icon';

export const Header = ({ onExport, onBack, onFormat, selectedFormat, onAutoFit, onZoomIn, onZoomOut }) => {
    return (
        <header className="flex flex-col bg-white border-b border-gray-200 sticky top-0 z-[100] shadow-sm transition-all duration-300">
            {/* Top Row: Navigation and Title */}
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center">
                    {onBack && (
                        <Button
                            shape="circle"
                            icon={<IconLeft />}
                            onClick={onBack}
                            className="mr-2"
                        />
                    )}
                </div>
                <h1 className="text-gray-900 text-lg font-bold leading-tight flex-1 text-center">
                    Excel 生成器
                </h1>

                {/* Export Button - Only show if onExport is provided */}
                <div className="flex items-center w-8">
                    {onExport && (
                        <Tooltip content="导出 Excel">
                            <Button
                                type="primary"
                                shape="circle"
                                icon={<IconExport />}
                                onClick={onExport}
                            />
                        </Tooltip>
                    )}
                </div>
            </div>

            {/* Bottom Row: Formatting Tools - Only show if onFormat is provided */}
            {onFormat && (
                <div className="flex items-center justify-center px-4 py-2 border-t border-gray-100 bg-gray-50 overflow-x-auto">
                    <div className="flex items-center space-x-2">
                        {/* Auto Fit Button */}
                        {onAutoFit && (
                            <>
                                <Button
                                    size="default"
                                    type="primary"
                                    status="success"
                                    onClick={onAutoFit}
                                    className="px-4"
                                >
                                    自动适配
                                </Button>
                                <Divider type="vertical" className="h-4 mx-2" />
                            </>
                        )}

                        {onZoomIn && (
                            <>
                                <Tooltip content="放大表格">
                                    <Button
                                        shape="circle"
                                        size="small"
                                        type="secondary"
                                        icon={<IconZoomIn />}
                                        onClick={onZoomIn}
                                    />
                                </Tooltip>
                                <Tooltip content="缩小表格">
                                    <Button
                                        shape="circle"
                                        size="small"
                                        type="secondary"
                                        icon={<IconZoomOut />}
                                        onClick={onZoomOut}
                                    />
                                </Tooltip>
                                <Divider type="vertical" className="h-4 mx-2" />
                            </>
                        )}

                        <Tooltip content="字号放大">
                            <Button
                                shape="circle"
                                size="small"
                                type={selectedFormat?.fontSize && selectedFormat.fontSize > 14 ? 'primary' : 'secondary'}
                                icon={<IconPlus />}
                                onClick={() => onFormat('fontSizeIncrease')}
                            />
                        </Tooltip>

                        <Tooltip content="字号缩小">
                            <Button
                                shape="circle"
                                size="small"
                                type='secondary'
                                icon={<IconMinus />}
                                onClick={() => onFormat('fontSizeDecrease')}
                            />
                        </Tooltip>

                        <Divider type="vertical" className="h-4 mx-2" />

                        <Tooltip content="加粗">
                            <Button
                                shape="circle"
                                size="small"
                                type={selectedFormat?.bold ? 'primary' : 'secondary'}
                                icon={<IconBold />}
                                onClick={() => onFormat('bold')}
                            />
                        </Tooltip>
                    </div>
                </div>
            )}
        </header>
    );
};
