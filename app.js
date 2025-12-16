const  express  =  require('express');
const  mongoose  =  require('mongoose');
const cors = require('cors');
const RateLimiter  =  require('./middleware/rateLimiter');
const dotenv = require('dotenv');
const helmet = require('helmet');

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/rate-limiter')

    .then(() => console.log('MongoDB connected'))
    .catch((err)=> console.error('MongoDB connection error:', err),
    console.log('Using MongoDB URI:', process.env.MONGODB_URI))




app.use(helmet());
app.use(cors());
app.use(express.json());

app.set('trust proxy', true);

const rateLimiter = new RateLimiter(
    parseInt (process.env.USER_RATE_LIMIT) || 5,
    parseInt( process.env.IP_RATE_LIMIT) || 20,
    parseInt (process.env.WINDOW_MS) || 60000
);


app.get('/health', (req, res) => {
    res.json({status: 'ok', timestamp: new Date().toString(), 
        rateLimits:{
            user: parseInt(process.env.USER_RATE_LIMIT) || 5,
            ip: parseInt(process.env.IP_RATE_LIMIT) || 20
        }
    });
})


app.get('/data', rateLimiter.checkRateLimit.bind(rateLimiter), (req, res) => {
    const userId = req.headers["userid"] || req.headers["userId"] || "anonymous";
    const ipAddress = req.ip || req.connection.remoteAddress;

    res.json({
        success: true,
        message: "Data fetched successfully",

        data:{
            timestamp: new Date().toString(),
            user: userId || "anonymous",
            clientIP: ipAddress,
            message: "Hello, this is your data!",
            sampleData:{
                id: '12345',
                name: 'sample data',
                value: Math.random() * 100,
                createdAt: new Date().toString()
            }
        },
        rareLimitInfo:{
            note: "check the headers for limit Information details",
        }
    })
})


app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Internal Server Error', error:process.env.NODE_ENV === 'development' ? err.message: undefined });
})


app.use((req, res)=>{
    res.status(404).json({ success: false, message: 'Endpoint Not Found' });
})

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
    console.log(`Health check endpoint: http://localhost:${port}/health`);
    console.log(`Rate limits : ${process.env.USER_RATE_LIMIT || 5} requests/user/minute`);
    console.log(`      :${process.env.IP_RATE_LIMIT || 20} requests/IP/minute`)
});



