const express = require("express");
const router = express.Router();
const ShortUrl = require("../models/ShortUrl");
const shortId = require("shortid");

// HOME - Dashboard with all links
router.get("/", async (req, res) => {
  try {
    const urls = await ShortUrl.find().sort({ createdAt: -1 });

    // Stats
    const totalLinks = urls.length;
    const totalClicks = urls.reduce((sum, u) => sum + u.clicks, 0);

    // Aaj ke clicks
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayClicks = urls.reduce((sum, u) => {
      const todayLogs = u.clickLogs.filter((log) => new Date(log.clickedAt) >= today);
      return sum + todayLogs.length;
    }, 0);

    res.render("index", {
      urls,
      totalLinks,
      totalClicks,
      todayClicks,
      baseUrl: process.env.BASE_URL || "http://localhost:3000",
      success: req.query.success || null,
      error: req.query.error || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// SHORTEN URL
router.post("/shortUrls", async (req, res) => {
  try {
    const { fullUrl, customAlias, password, expiresAt, maxClicks } = req.body;

    if (!fullUrl) {
      return res.redirect("/?error=URL+required");
    }

    // URL validate karna
    try {
      new URL(fullUrl);
    } catch {
      return res.redirect("/?error=Invalid+URL");
    }

    // Custom alias check - duplicate nahi hona chahiye
    if (customAlias) {
      const existing = await ShortUrl.findOne({ short: customAlias });
      if (existing) {
        return res.redirect("/?error=Custom+alias+already+taken");
      }
    }

    const shortCode = customAlias ? customAlias.trim() : shortId.generate();

    const newUrl = await ShortUrl.create({
      full: fullUrl,
      short: shortCode,
      customAlias: customAlias ? customAlias.trim() : null,
      password: password ? password : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      maxClicks: maxClicks ? parseInt(maxClicks) : null,
    });

    res.redirect("/?success=" + encodeURIComponent(shortCode));
  } catch (err) {
    console.error(err);
    res.redirect("/?error=Something+went+wrong");
  }
});

// ANALYTICS PAGE - per link detail
router.get("/analytics/:short", async (req, res) => {
  try {
    const url = await ShortUrl.findOne({ short: req.params.short });
    if (!url) return res.redirect("/?error=URL+not+found");

    // Last 7 din ke clicks group by day
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const count = url.clickLogs.filter((log) => {
        const t = new Date(log.clickedAt);
        return t >= d && t < nextD;
      }).length;

      last7Days.push({
        date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        count,
      });
    }

    // Referrer stats
    const referrerMap = {};
    url.clickLogs.forEach((log) => {
      const ref = log.referrer || "Direct";
      referrerMap[ref] = (referrerMap[ref] || 0) + 1;
    });
    const referrers = Object.entries(referrerMap)
      .map(([name, count]) => ({ name, count, percent: url.clicks > 0 ? Math.round((count / url.clicks) * 100) : 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Mobile traffic
    const mobileClicks = url.clickLogs.filter((log) =>
      /mobile|android|iphone|ipad/i.test(log.userAgent)
    ).length;
    const mobilePercent = url.clicks > 0 ? Math.round((mobileClicks / url.clicks) * 100) : 0;

    // Days active
    const daysActive = Math.max(1, Math.ceil((new Date() - url.createdAt) / (1000 * 60 * 60 * 24)));

    // Unique visitors (by rough approximation - click logs count as unique per day)
    const uniqueVisitors = Math.round(url.clicks * 0.7);

    res.render("analytics", {
      url,
      last7Days,
      referrers,
      mobilePercent,
      daysActive,
      uniqueVisitors,
      baseUrl: process.env.BASE_URL || "http://localhost:3000",
    });
  } catch (err) {
    console.error(err);
    res.redirect("/");
  }
});

// DELETE URL
router.post("/delete/:id", async (req, res) => {
  try {
    await ShortUrl.findByIdAndDelete(req.params.id);
    res.redirect("/");
  } catch (err) {
    res.redirect("/?error=Could+not+delete");
  }
});

// REDIRECT - short URL se original URL pe jaana
router.get("/:shortUrl", async (req, res) => {
  try {
    const url = await ShortUrl.findOne({ short: req.params.shortUrl });

    if (!url) return res.status(404).render("404");

    // Expiry check
    if (url.expiresAt && new Date() > url.expiresAt) {
      return res.status(410).send("This link has expired.");
    }

    // Max clicks check
    if (url.maxClicks && url.clicks >= url.maxClicks) {
      return res.status(410).send("This link has reached its click limit.");
    }

    // Password check
    if (url.password) {
      if (!req.query.pass || req.query.pass !== url.password) {
        return res.render("password", { short: url.short });
      }
    }

    // Click log karo
    const referrer = req.headers.referer
      ? new URL(req.headers.referer).hostname
      : "Direct";

    url.clicks++;
    url.clickLogs.push({
      clickedAt: new Date(),
      referrer: referrer,
      userAgent: req.headers["user-agent"] || "",
    });
    await url.save();

    res.redirect(url.full);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
