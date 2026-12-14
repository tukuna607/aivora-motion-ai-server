
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));

const PORT = process.env.PORT || 3000;
const FAL_KEY = process.env.FAL_KEY;
const MODEL = "minimax/h3-max-turbo/text-to-video";

app.get("/", (req, res) => {
    res.json({
        name: "Aivora Motion AI",
        status: "Backend is running",
        version: "1.1.0"
    });
});

app.get("/health", (req, res) => {
    res.json({
        success: true,
        message: "Aivora Motion AI server is healthy",
        videoAPI: FAL_KEY ? "configured" : "missing"
    });
});

// Submit Text-to-Video request
app.post("/api/generate", async (req, res) => {
    try {
        if (!FAL_KEY) {
            return res.status(500).json({
                success: false,
                message: "FAL_KEY is not configured"
            });
        }

        const { prompt, mode, duration } = req.body;

        if (typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a video prompt"
            });
        }

        if (mode !== "text-to-video") {
            return res.status(400).json({
                success: false,
                message: "Currently only Text-to-Video is enabled"
            });
        }

        // Initial safe test: 5-second video
        if (Number(duration) !== 5) {
            return res.status(400).json({
                success: false,
                message: "Initial test supports 5-second videos only"
            });
        }

        const response = await fetch(
            `https://queue.fal.run/${MODEL}`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Key ${FAL_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    prompt: prompt.trim(),
                    duration: 5,
                    resolution: "480P",
                    aspect_ratio: "16:9",
                    prompt_expansion_mode: "balanced",
                    enable_safety_checker: true
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("fal submit error:", response.status, data);
            return res.status(502).json({
                success: false,
                message: "Video request failed",
                details: data
            });
        }

        res.json({
            success: true,
            message: "Video generation started",
            requestId: data.request_id
        });

    } catch (error) {
        console.error("Generate error:", error.message);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});

// Check generation status
app.get("/api/status/:id", async (req, res) => {
    try {
        const response = await fetch(
            `https://queue.fal.run/${MODEL}/requests/${encodeURIComponent(req.params.id)}/status`,
            {
                headers: {
                    "Authorization": `Key ${FAL_KEY}`
                }
            }
        );

        const data = await response.json();
        res.status(response.status).json(data);

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not check video status"
        });
    }
});

// Get completed video
app.get("/api/result/:id", async (req, res) => {
    try {
        const response = await fetch(
            `https://queue.fal.run/${MODEL}/requests/${encodeURIComponent(req.params.id)}`,
            {
                headers: {
                    "Authorization": `Key ${FAL_KEY}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json(data);
        }

        res.json({
            success: true,
            video: data.video,
            expanded_prompt: data.expanded_prompt
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not get video result"
        });
    }
});

app.listen(PORT, () => {
    console.log(`Aivora Motion AI running on port ${PORT}`);
});
