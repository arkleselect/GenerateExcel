import React, { useState } from 'react';
import { PlusCircle, Edit2 } from 'lucide-react';

const InputForm = ({ columns, onAdd, onEditColumns }) => {
    const [formData, setFormData] = useState({});

    const handleChange = (col, value) => {
        setFormData(prev => ({ ...prev, [col]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (Object.keys(formData).length === 0) return;
        onAdd(formData);
        setFormData({}); // Reset form
    };

    return (
        <div className="bg-white p-4 rounded-lg shadow mb-4">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-700">录入新数据</h2>
                <button
                    onClick={onEditColumns}
                    className="text-sm text-indigo-600 flex items-center hover:text-indigo-800"
                >
                    <Edit2 size={16} className="mr-1" />
                    修改列头
                </button>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-4 mb-4">
                    {columns.map((col, index) => (
                        <div key={index}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">{col}</label>
                            <input
                                type="text"
                                value={formData[col] || ''}
                                onChange={(e) => handleChange(col, e.target.value)}
                                placeholder={`请输入 ${col}`}
                                className="block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:border-indigo-500 focus:ring-indigo-500"
                            />
                        </div>
                    ))}
                </div>
                <button
                    type="submit"
                    className="w-full flex items-center justify-center bg-indigo-600 text-white px-4 py-3 rounded-md hover:bg-indigo-700 transition font-medium text-lg"
                >
                    <PlusCircle size={20} className="mr-2" />
                    确认添加
                </button>
            </form>
        </div>
    );
};

export default InputForm;
