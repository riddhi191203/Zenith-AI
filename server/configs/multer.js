import multer from "multer";
import fs from "fs";

const MB = 1024 * 1024;

// The first bytes of a file say what it really is; the name and MIME type can lie.
const signatures = {
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
  "application/pdf": (b) => b.toString("latin1", 0, 5) === "%PDF-",
  // A DOCX is a zip; the name tells it from other zips, and reading it does the rest.
  "application/docx": (b, name) => b.toString("latin1", 0, 2) === "PK" && /\.docx$/i.test(name),
  // Plain text has no signature; it is checked when decoded.
  "text/plain": (b, name) => /\.txt$/i.test(name),
};

const readHeader = async (path) => {
  const file = await fs.promises.open(path, "r");
  try {
    const header = Buffer.alloc(12);
    await file.read(header, 0, 12, 0);
    return header;
  } finally {
    await file.close();
  }
};

const singleUpload = ({ field, types, maxMB, typeMessage }) => {
  const receive = multer({
    storage: multer.diskStorage({}),
    limits: { fileSize: maxMB * MB, files: 1, fields: 5 },
  }).single(field);

  const reject = (res, message) => res.status(400).json({ success: false, message });

  return (req, res, next) => {
    receive(req, res, async (error) => {
      if (error) {
        return reject(res, error.code === "LIMIT_FILE_SIZE" ? `File must be ${maxMB}MB or smaller.` : "Upload failed.");
      }
      if (!req.file) return next();

      try {
        const header = await readHeader(req.file.path);
        const type = types.find((name) => signatures[name](header, req.file.originalname));

        if (!type) {
          await fs.promises.unlink(req.file.path).catch(() => {});
          return reject(res, typeMessage);
        }

        req.file.mimetype = type;
        next();
      } catch (readError) {
        next(readError);
      }
    });
  };
};

export const imageUpload = singleUpload({
  field: "image",
  types: ["image/png", "image/jpeg", "image/webp"],
  maxMB: 10,
  typeMessage: "Upload a JPG, PNG or WEBP image.",
});

export const resumeUpload = singleUpload({
  field: "resume",
  types: ["application/pdf"],
  maxMB: 5,
  typeMessage: "Upload a PDF file.",
});

export const documentUpload = singleUpload({
  field: "document",
  types: ["application/pdf", "application/docx", "text/plain"],
  maxMB: 5,
  typeMessage: "Upload a PDF, DOCX or TXT file.",
});
