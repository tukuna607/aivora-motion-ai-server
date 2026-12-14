
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));

const PORT = process.env.PORT || 3000;

// Home route
app.get("/", (req, res) => {
    res.json({
        name: "Aivora Motion AI",
        status: "Backend is running",
        version: "1.0.0"
    });
});

// Health check
app.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "Aivora Motion AI server is healthy"
    });
});

// Video generation API
app.post("/api/generate", async (req, res) => {
    try {
        const { prompt, mode, duration } = req.body;

        if (!prompt || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a video prompt"
            });
        }

        if (!["text-to-video", "image-to-video"].includes(mode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid video generation mode"
            });
        }

        if (![20, 30, 40].includes(Number(duration))) {
            return res.status(400).json({
                success: false,
                message: "Duration must be 20, 30 or 40 seconds"
            });
        }

        return res.status(501).json({
            success: false,
            message: "Video generation provider is not connected yet",
            prompt: prompt,
            mode: mode,
            duration: Number(duration)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Aivora Motion AI running on port ${PORT}`);
});
      
