const express = require("express");
const dotenv = require("dotenv");
const multer = require("multer");
const path = require("path");
const Replicate = require("replicate");
const fs = require("fs").promises;

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

app.use("/uploads", express.static("uploads"));
app.use(express.json());

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

// Root test route
app.get("/", (req, res) => {
  res.send("🧠 Face Swap backend running locally!");
});

// Upload route
app.post("/api/upload", upload.single("selfie"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const fileUrl = `http://localhost:${port}/uploads/${req.file.filename}`;
  res.json({ selfieUrl: fileUrl });
});

// Face-swap route (using cdingram/face-swap)
app.post("/api/faceswap", async (req, res) => {

    const { swap_image } = req.body;

    const input_image = await fs.readFile("./uploads/body.jpg");

    if (!swap_image) {
      return res.status(400).json({ error: "Missing swap_image" });
    }
  
    try {
      const output = await replicate.run(
        "cdingram/face-swap:d1d6ea8c8be89d664a07a457526f7128109dee7030fdac424788d762c71ed111",
        {
          input: {
            swap_image,   // person whose face will be transferred
            input_image,  // base/body image to receive the face
          },
        }
      );
  
      console.log("✅ Raw AI Output:", output.url());

      const urlObject = output.url?.() || output.url;
      const resultUrl = urlObject?.href || null;
  
      if (resultUrl) {
        console.log("✅ Output URL:", resultUrl);
        res.json({ url: resultUrl });
      } else {
        res.json({ message: "Unexpected output format", output });
      }
  
    } catch (err) {
      console.error("❌ Error during face swap:", err);
      res.status(500).json({ error: "Face swap failed" });
    }
  });

app.listen(port, () => {
  console.log(`✅ Server running on http://localhost:${port}`);
});
