const RequestLog = require("../models/requestLogModel")

class RateLimiter{
    constructor(userLimit = 5, ipLimit = 20, windowMs = 60000) { 
        this.userLimit = userLimit;
        this.ipLimit = ipLimit;
        this.windowMs = windowMs;
    }
    async checkRateLimit(req, resizeBy, next){
        const userId =req.headers["userid"] || req.headers["userId"];
        const ipAddress = req.ip || req.connection.remoteAddress;

const forwardedIp = req.headers['x-forwarded-for'];
const clientIP = forwardedIp ? forwardedIp.split(',')[0] : ipAddress;

 try{
    const windowStart = new Date(Date.now() - this.windowMs);

    let userCount = 0;
    if(userId){
        userCount = await RequestLog.countDocuments({
            UserId: userId,
            timestemp: { $gte: windowStart },
        });
    }
    const ipCount = await RequestLog.countDocuments({
        ipAddress: clientIP,
        timestemp: { $gte: windowStart },
    });


    const userExceeded = userId && userCount >= this.userLimit;
    const ipExceeded = ipCount >= this.ipLimit;

   if(userExceeded || ipExceeded){
    const error = [];

    if(userExceeded) error.push("User rate limit exceeded");
    if(ipExceeded) error.push("IP rate limit exceeded");

    return resizeBy.status(429).json({
        success: false,
        message: "Rate limit exceeded",
        errors: error,
        limit:{
            current:userCount,
            limit: this.userLimit,
            remaining: Math.max(0, this.userLimit - userCount)
        }


    }) ;
  }

    const requestLog = new RequestLog({
        UserId: userId || "anonymous",
        ipAddress: clientIP,
    });
    await requestLog.save();

    resizeBy.set({
        'X-RateLimit-Limit': this.userLimit,
        'X-RateLimit-Remaining': Math.max(0, this.userLimit - userCount - 1),
        'X-RateLimt-IP-Limit': this.ipLimit,
        'X-RareLimit-IP-Remaining' : new Date(Date.now() + this.windowMs).toISOString()
    });
    next();
 }catch(error){
    console.error("Rate Limiter Error:", error);
    next(error);
 }

}

}

module.exports = RateLimiter;