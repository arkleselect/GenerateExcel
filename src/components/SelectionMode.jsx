import React, { useState } from 'react';
import { Steps, Form, Input, Button, List, Message, Card, Space, Popconfirm, Tag, Typography, Table } from '@arco-design/web-react';
import { IconPlus, IconDelete, IconLeft, IconDownload, IconEdit } from '@arco-design/web-react/icon';
import { Header } from './Toolbar';
import { getExcelFile, generateExcel } from '../utils/excelGenerator';
import { saveToLocal, shareFile } from '../utils/fileHandler';
import ExportModal from './ExportModal';
import TitleModal from './TitleModal';

const Step = Steps.Step;
const FormItem = Form.Item;
const { Text } = Typography;

const SelectionMode = ({ onBack, setIsDirty, setIsModalOpen }) => {
    const [currentStep, setCurrentStep] = useState(1);
    const [columns, setColumns] = useState([]);
    const [data, setData] = useState([]);
    const [colInput, setColInput] = useState('');
    // isDirty is lifted to App
    const [showExportModal, setShowExportModal] = useState(false);
    const [showTitleModal, setShowTitleModal] = useState(false);
    const [exportTitle, setExportTitle] = useState('');

    // Sync modal state with App
    React.useEffect(() => {
        setIsModalOpen(showExportModal);
    }, [showExportModal, setIsModalOpen]);

    // Form for data entry
    const [dataForm] = Form.useForm();

    const handleBack = () => {
        // Handled by App.jsx interception if dirty
        onBack();
    };

    const handleAddColumn = () => {
        if (!colInput.trim()) return;
        if (columns.includes(colInput.trim())) {
            Message.warning('列名重复');
            return;
        }
        setColumns([...columns, colInput.trim()]);
        setColInput('');
        setIsDirty(true);
    };

    const handleRemoveColumn = (col) => {
        setColumns(columns.filter(c => c !== col));
        setIsDirty(true);
    };

    const handleNextStep = () => {
        if (columns.length === 0) {
            Message.warning('请至少添加一列');
            return;
        }
        setCurrentStep(2);
    };

    const handleAddData = (values) => {
        setData([...data, values]);
        dataForm.resetFields();
        Message.success('录入成功');
        setIsDirty(true);
        // Scroll to bottom or keep focus?
    };

    const handleDeleteRow = (index) => {
        setData(data.filter((_, i) => i !== index));
        setIsDirty(true);
    };

    const handleExport = () => {
        if (data.length === 0) {
            Message.warning("暂无数据可导出");
            return;
        }
        setShowExportModal(true);
    };

    const handleShare = async (fileName, mode) => {
        // 1. Convert Data Rows
        const dataRows = data.map(rowObj => {
            return columns.map(col => {
                return { v: rowObj[col] || '', s: {} };
            });
        });

        // 2. Create Header Row
        const headerRow = columns.map(col => ({
            v: String(col),
            s: {
                bold: true,
                alignment: { horizontal: 'center', vertical: 'center' },
                fill: { fgColor: { rgb: "EFEFEF" } }
            }
        }));

        // 3. Combine
        let exportRows = [headerRow, ...dataRows];

        const options = {};

        // Handle Title
        if (exportTitle) {
            const titleRow = [
                {
                    v: exportTitle,
                    s: {
                        bold: true,
                        alignment: { horizontal: 'center', vertical: 'center' },
                        font: { sz: 14, bold: true }
                    }
                },
                null // Placeholder
            ];

            // Prepend title row
            exportRows = [titleRow, ...exportRows];

            // Add Merge
            // Merge A1 to LastColumn1 (0,0 to 0, columns.length - 1)
            options.merges = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(0, columns.length - 1) } }
            ];
        }

        // 4. Calculate Auto Fit Dimensions
        const sheetCols = [];
        const sheetRows = []; // Array of { hpx: number } | null

        // Initialize col widths with header length
        columns.forEach((col, i) => {
            sheetCols[i] = { wch: Math.max(10, String(col).length * 2) };
        });

        // Add header row height (standard)
        if (exportTitle) {
            sheetRows.push({ hpx: 30 }); // Title Row
        }
        sheetRows.push({ hpx: 30 }); // Header Row

        // Iterate data to adjust cols and calculate row heights
        dataRows.forEach(row => {
            let maxLinesInRow = 1;

            row.forEach((cell, colIndex) => {
                const val = String(cell.v || '');
                const len = val.length;

                // Logic: <= 8 chars -> Fit Width
                if (len > 0 && len <= 8) {
                    // Update column width if this cell is wider than current max
                    // 2 chars approx width per chinese char? XLSX wch is vague.
                    // Let's assume wch = len * 2 + padding
                    const requiredWidth = len * 2 + 2;
                    if (requiredWidth > sheetCols[colIndex].wch) {
                        sheetCols[colIndex].wch = requiredWidth;
                    }
                }

                // Logic: > 8 chars -> Wrap (Increase Row Height)
                // We don't Expand Width beyond a certain point if it's long?
                // Or user implies: If <=8, ensure wide enough. If >8, ensure row tall enough.
                if (len > 8) {
                    // Force wrap height. 
                    // Assume ~8-10 chars per line in a standard ~15-20 width cell?
                    maxLinesInRow = Math.max(maxLinesInRow, 2);
                }
            });

            // Set row height based on max lines
            if (maxLinesInRow > 1) {
                sheetRows.push({ hpx: maxLinesInRow * 20 + 10 }); // ~50px
            } else {
                sheetRows.push(null); // default
            }
        });

        try {
            options.cols = sheetCols;
            options.rows = sheetRows;
            const file = getExcelFile(columns, exportRows, fileName, options);

            if (mode === 'save') {
                await saveToLocal(file, fileName);
                setIsDirty(false);
                setShowExportModal(false);
            } else if (mode === 'share') {
                await shareFile(file, fileName);
                setIsDirty(false);
                setShowExportModal(false);
            }
        } catch (e) {
            console.error("Operation failed", e);
        }
    };

    return (
        <div className="flex flex-col h-screen w-full bg-gray-50 text-gray-900 font-sans">
            <Header onExport={null} onBack={handleBack} />



            <div className="flex-1 overflow-y-auto p-4 w-full pb-24">
                <Steps current={currentStep} className="mb-6" size="small">
                    <Step title="定义列头" />
                    <Step title="录入数据" />
                </Steps>

                {currentStep === 1 && (
                    <div className="flex flex-col h-full">
                        <Card className="mb-4" title="添加列名">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="列名 (如: 姓名, 电话)"
                                    value={colInput}
                                    onChange={setColInput}
                                    onPressEnter={handleAddColumn}
                                    className="flex-1"
                                />
                                <Button type="primary" onClick={handleAddColumn} icon={<IconPlus />}>
                                    添加
                                </Button>
                            </div>
                        </Card>

                        <div className="flex-1">
                            <div className="text-gray-500 mb-2 text-sm ml-1">已添加的列 ({columns.length})</div>
                            <div className="flex flex-col gap-2">
                                {columns.length === 0 && (
                                    <div className="bg-white p-8 rounded text-center text-gray-400 border border-dashed border-gray-200">
                                        暂无列信息，请在上方添加
                                    </div>
                                )}
                                {columns.map(col => (
                                    <div key={col} className="bg-white p-3 rounded shadow-sm border border-gray-100 flex justify-between items-center animate-in slide-in-from-bottom-2 fade-in duration-300">
                                        <span className="font-medium text-gray-700">{col}</span>
                                        <Button
                                            type="text"
                                            status="danger"
                                            icon={<IconDelete />}
                                            onClick={() => handleRemoveColumn(col)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 z-10">
                            <Button type="primary" long size="large" onClick={handleNextStep}>
                                下一步 ({columns.length}列)
                            </Button>
                        </div>
                    </div>
                )}

                {currentStep === 2 && (
                    <div className="flex flex-col gap-4">
                        {/* Data Entry Card */}
                        <Card title="录入新数据" className="shadow-sm">
                            <Form form={dataForm} layout="vertical" onSubmit={handleAddData}>
                                <div className="grid grid-cols-1 gap-0">
                                    {columns.map(col => (
                                        <FormItem label={col} field={col} key={col} rules={[{ required: true, message: '必填' }]}>
                                            <Input placeholder={`输入${col}`} />
                                        </FormItem>
                                    ))}
                                </div>
                                <Button type="primary" htmlType="submit" long icon={<IconPlus />} className="mt-2">
                                    确认添加
                                </Button>
                            </Form>
                        </Card>

                        {/* Data Table (Mobile Friendly with Scroll) */}
                        <div>
                            <div className="flex justify-between items-center mb-2 px-1">
                                <div className="font-bold text-gray-700">已录入 ({data.length})</div>
                                <Button type="text" size="small" onClick={() => setCurrentStep(1)}>
                                    <IconEdit /> 修改列头
                                </Button>
                            </div>

                            <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden pb-1">
                                <Table
                                    data={data}
                                    rowKey={(r, i) => i}
                                    pagination={false}
                                    size="middle"
                                    scroll={{ x: true, y: 400 }}
                                    columns={[
                                        ...columns.map(col => ({
                                            title: col,
                                            dataIndex: col,
                                            width: 120, // fixed width to force scroll
                                            render: (val) => <div className="truncate">{val || '-'}</div>
                                        })),
                                        {
                                            title: '操作',
                                            fixed: 'right',
                                            width: 60,
                                            render: (_, __, index) => (
                                                <Popconfirm
                                                    title="删除此行？"
                                                    onOk={() => handleDeleteRow(index)}
                                                >
                                                    <Button type="text" status="danger" icon={<IconDelete />} />
                                                </Popconfirm>
                                            )
                                        }
                                    ]}
                                    noDataElement={<div className="p-8 text-center text-gray-400">暂无数据</div>}
                                />
                            </div>
                            <div className="h-20"></div> {/* Spacer for fixed bottom bar */}
                        </div>

                        {/* Fixed Bottom Export Bar */}
                        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 z-10 flex gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
                            <div className="flex-1 flex flex-col justify-center">
                                {/* Removed count text */}
                            </div>
                            <div className="flex justify-end gap-3 w-full">
                                <Button
                                    onClick={() => setShowTitleModal(true)}
                                    className="px-4 py-2.5 h-auto rounded-lg font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 transition-colors"
                                >
                                    {exportTitle ? `标题: ${exportTitle}` : '设置标题'}
                                </Button>
                                <Button type="primary" status="success" size="large" icon={<IconDownload />} onClick={handleExport} className="w-auto px-6 h-auto">
                                    导出 Excel
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <ExportModal
                isOpen={showExportModal}
                onClose={() => setShowExportModal(false)}
                defaultFileName={React.useMemo(() => `Excel填表_${new Date().toISOString().slice(0, 10)}.xlsx`, [])}
                onShare={handleShare}
            />

            <TitleModal
                isOpen={showTitleModal}
                onClose={() => setShowTitleModal(false)}
                onConfirm={setExportTitle}
                initialTitle={exportTitle}
            />
        </div>
    );
};

export default SelectionMode;
