import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Message } from '@arco-design/web-react';
import { Capacitor } from '@capacitor/core';

// Helper to convert Blob to Base64
const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

// Helper for Web Download
const downloadWeb = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    // Message.success('已开始下载');
    return url;
};

/**
 * Save file to local storage (Documents)
 * @param {Blob} blob 
 * @param {string} fileName 
 */
export const saveToLocal = async (blob, fileName) => {
    try {
        if (Capacitor.getPlatform() === 'web') {
            return downloadWeb(blob, fileName);
        }

        const base64Data = await blobToBase64(blob);
        // Remove "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64," prefix
        const base64Content = base64Data.split(',')[1];

        const result = await Filesystem.writeFile({
            path: fileName,
            data: base64Content,
            directory: Directory.Documents,
            encoding: Encoding.UTF8, // Binary data doesn't strictly follow UTF8 but Capacitor handles base64 string as data
            recursive: true
        });

        console.log(`文件已保存到文档目录: ${fileName}`);
        // Message.success(`文件已保存到文档目录: ${fileName}`);
        return result.uri;
    } catch (e) {
        console.error('Save failed', e);
        console.error('保存失败: ' + e.message);
        // Message.error('保存失败: ' + e.message);
        throw e;
    }
};

/**
 * Share file using system share sheet
 * @param {Blob} blob 
 * @param {string} fileName 
 */
export const shareFile = async (blob, fileName) => {
    try {
        if (Capacitor.getPlatform() === 'web') {
            // Web Share API with File
            if (navigator.share && navigator.canShare) {
                const file = new File([blob], fileName, { type: blob.type });
                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: '分享 Excel',
                        text: '我制作了一个表格，请查收。'
                    });
                    return true;
                }
            }
            // Fallback to download if web share not supported/possible
            console.log("Web Share API not supported for files, falling back to download");
            downloadWeb(blob, fileName);
            // Message.info('您的浏览器不支持直接分享文件，已为您下载');
            return true;
        }

        const base64Data = await blobToBase64(blob);
        const base64Content = base64Data.split(',')[1];

        // Write to cache first for sharable URI
        const result = await Filesystem.writeFile({
            path: fileName,
            data: base64Content,
            directory: Directory.Cache
        });

        await Share.share({
            title: '分享 Excel',
            text: '我制作了一个表格，请查收。',
            url: result.uri,
            dialogTitle: '分享文件'
        });

        return true;
    } catch (e) {
        console.error('Share failed', e);
        if (e.name !== 'AbortError') {
            console.error('分享失败: ' + e.message);
            // Message.error('分享失败: ' + e.message);
        }
        throw e;
    }
};
