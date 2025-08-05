const express = require('express');
const multer = require('multer');
const mammoth = require('mammoth');
const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.post('/upload', upload.array('files'), async (req, res) => {
    try {
        let allText = '';
        
        for (const file of req.files) {
            const filePath = path.join(__dirname, file.path);
            let text = '';
            
            if (file.originalname.endsWith('.docx')) {
                const result = await mammoth.extractRawText({ path: filePath });
                text = result.value;
            } else if (file.originalname.endsWith('.pdf')) {
                const pdfBytes = fs.readFileSync(filePath);
                const pdfDoc = await PDFDocument.load(pdfBytes);
                for (let i = 0; i < pdfDoc.getPageCount(); i++) {
                    const page = pdfDoc.getPage(i);
                    const { text: pageText } = await page.getTextContent();
                    text += pageText + '\n';
                }
            } else if (file.originalname.endsWith('.txt')) {
                text = fs.readFileSync(filePath, 'utf-8');
            }
            
            allText += text + '\n';
            fs.unlinkSync(filePath);
        }
        
        res.json({ content: allText });
    } catch (error) {
        console.error('文件解析出错:', error);
        res.status(500).json({ error: '文件解析出错' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
});