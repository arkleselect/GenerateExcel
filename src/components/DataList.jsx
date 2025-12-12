import React from 'react';
import { Trash2 } from 'lucide-react';

const DataList = ({ columns, data, onDelete }) => {
    if (data.length === 0) {
        return (
            <div className="text-center text-gray-500 py-8 bg-white rounded-lg shadow">
                暂无数据，请在上方录入。
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-10">
                            #
                        </th>
                        {columns.map((col, index) => (
                            <th key={index} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                {col}
                            </th>
                        ))}
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                            操作
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.map((row, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-gray-50">
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                                {rowIndex + 1}
                            </td>
                            {columns.map((col, colIndex) => (
                                <td key={colIndex} className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                                    {row[col] || '-'}
                                </td>
                            ))}
                            <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button
                                    onClick={() => onDelete(rowIndex)}
                                    className="text-red-500 hover:text-red-700"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default DataList;
