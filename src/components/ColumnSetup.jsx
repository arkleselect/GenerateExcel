import React, { useState } from 'react';
import { Plus, X, Settings } from 'lucide-react';

const ColumnSetup = ({ columns, setColumns, onComplete }) => {
    const [newColName, setNewColName] = useState('');

    const addColumn = (e) => {
        e.preventDefault();
        if (!newColName.trim()) return;
        if (columns.includes(newColName.trim())) {
            alert('列名不能重复');
            return;
        }
        setColumns([...columns, newColName.trim()]);
        setNewColName('');
    };

    const removeColumn = (index) => {
        const newCols = columns.filter((_, i) => i !== index);
        setColumns(newCols);
    };

    return (
        <div className="bg-white p-4 rounded-lg shadow mb-4">
            <h2 className="text-lg font-semibold mb-4 flex items-center text-gray-700">
                <Settings className="mr-2" size={20} />
                第一步：设置表格列头
            </h2>

            <div className="flex flex-wrap gap-2 mb-4">
                {columns.map((col, index) => (
                    <div key={index} className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full flex items-center">
                        <span className="mr-2 font-medium">{col}</span>
                        <button onClick={() => removeColumn(index)} className="text-indigo-500 hover:text-indigo-700">
                            <X size={16} />
                        </button>
                    </div>
                ))}
                {columns.length === 0 && (
                    <span className="text-gray-400 text-sm py-1">暂无列，请在下方添加</span>
                )}
            </div>

            <form onSubmit={addColumn} className="flex gap-2 mb-4">
                <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="输入列名 (例如: 姓名)"
                    className="flex-1 rounded-md border-gray-300 shadow-sm border p-2 focus:border-indigo-500 focus:ring-indigo-500"
                />
                <button
                    type="submit"
                    className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 font-medium"
                >
                    添加
                </button>
            </form>

            {columns.length > 0 && (
                <button
                    onClick={onComplete}
                    className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 transition font-medium"
                >
                    设置完成，开始录入数据
                </button>
            )}
        </div>
    );
};

export default ColumnSetup;
