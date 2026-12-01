require('./lib/config')
const express=require('express')
const bodyparser=require('body-parser')
const cors =require('cors')
const mongoose=require('mongoose')

const app=express();

app.use(cors());
app.use(bodyparser.json({limit:'3mb'}))
const customerroutes=require("./routes/customer");
const routesroute=require("./routes/route");
const bookingroute=require("./routes/booking")
app.use(bookingroute)
app.use(routesroute)
app.use(customerroutes)
for (const name of ["review","community","admin","notification","planner"]) {
    app.use(require(`./routes/${name}`))
}

const DBURL=process.env.MONGO_URL || "mongodb://127.0.0.1:27017/tedbus"
mongoose.connect(DBURL)
.then(()=>{
    console.log("Mongodb connected")
    require("./services/scheduler").start()
})
.catch(err=> console.error('Mongodb connection error:' ,err))

app.get('/',(req,res)=>{
    res.send('Hello , Ted bus is working')
})

const PORT= 5000
app.listen(PORT,()=>{
    console.log(`server is running on port ${PORT}`)
})
