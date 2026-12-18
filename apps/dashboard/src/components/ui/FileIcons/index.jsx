import WordIcon from "./word.svg?react";
import ExcelIcon from "./excel.svg?react";
import PdfIcon from "./pdf.svg?react";
import PngIcon from "./png.svg?react";
import JpgIcon from "./jpg.svg?react";
import GifIcon from "./gif.svg?react";

const FileIcons = ({ fileExtension }) => {
    const ext = fileExtension.toLowerCase();

    const wordExtensions = ["doc", "docx", "odt"];
    const excelExtensions = ["xls", "xlsx", "csv", "ods"];
    const pdfExtensions = ["pdf"];
    const pngExtensions = ["png"];
    const jpgExtensions = ["jpg", "jpeg"];
    const gifExtensions = ["gif"];

    if (wordExtensions.includes(ext)) return <WordIcon />;
    if (excelExtensions.includes(ext)) return <ExcelIcon />;
    if (pdfExtensions.includes(ext)) return <PdfIcon />;
    if (pngExtensions.includes(ext)) return <PngIcon />;
    if (jpgExtensions.includes(ext)) return <JpgIcon />;
    if (gifExtensions.includes(ext)) return <GifIcon />;

    return null;
}

export default FileIcons;