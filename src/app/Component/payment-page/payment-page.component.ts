import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataserviceService } from '../../service/dataservice.service';
import { HttpClient } from '@angular/common/http';
import { BusService } from '../../service/bus.service';
@Component({
  selector: 'app-payment-page',
  templateUrl: './payment-page.component.html',
  styleUrl: './payment-page.component.css'
})
export class PaymentPageComponent implements OnInit{
  passseatarray:any[]=[]
  passfare:number=0
  routedetails:any=[]
  busdepauturetime:number=0
  busarrivaltime:number=0
  customerid:any={}
  operatorname:string=''
  passengerdetails:any=[]
  email:string=''
  fare:number=0
  busid:string=''
  phonenumber:string=''
  departuredetails:any={}
  arrivaldetails:any={}
  duration:string=''
  isbuisnesstravel:boolean=false
  isinsurance:boolean=false
  iscoviddonated:Boolean=false
  traveldate:string=''
constructor(private route:ActivatedRoute, private dataservice : DataserviceService,private http:HttpClient,private busservice:BusService,private router:Router){}
ngOnInit(): void {
  this.route.params.subscribe(params=>{
    const passSeatsArray = params['selectedseat'];
    const email = params['passemail'];
    const phoneNumber = params['passphn'];
    const isBusinessTravel = params['passisbuisness'];
    const isInsurance = params['passinsurance'];
    const passFare=params['seatprice'];
    const busId=params['busid'];
    const busArrivalTime=params['busarrivaltime'];
    const busDepartureTime=params['busdeparturetime'];
    const iscoviddonated=params['passiscoviddonate'];
    const operatorname=params['operatorname']
    this.operatorname=operatorname
    this.traveldate=params['traveldate']
    this.passseatarray=passSeatsArray
    this.email=email
    this.phonenumber=phoneNumber
    this.isbuisnesstravel=isBusinessTravel
    this.isinsurance=isInsurance
    this.passfare=passFare
    this.busid=busId
    this.busarrivaltime=busArrivalTime
    this.busdepauturetime=busDepartureTime
    this.iscoviddonated=iscoviddonated
    this.getloggedinuser()
  })
  
  this.dataservice.currentdata.subscribe(data=>{
    this.routedetails=data;
    console.log(data)
  })
  this.dataservice.passdata.subscribe(data=>{
    this.passengerdetails=data;
    console.log(data)
  })
}
getloggedinuser():any{
    const loggedinuserjson=sessionStorage.getItem("Loggedinuser");
    if(loggedinuserjson){
      this.customerid=JSON.parse(loggedinuserjson)
    }
    else{
      alert("please login to continue")
    }
    return null;
}

makepayment():void{
  let myBooking: any = {};
    myBooking.customerId = this.customerid._id;
    myBooking.passengerDetails = this.passengerdetails;
    myBooking.email = this.customerid.email;
    myBooking.phoneNumber = this.phonenumber;
    myBooking.fare = this.passfare;
    myBooking.status = "upcoming";
    myBooking.busId = this.busid;
    let date=new Date();
    myBooking.bookingDate=`${date.getFullYear()}-${date.getMonth()+1}-${date.getDate()}`;
    myBooking.seats = this.passseatarray;
    myBooking.departureDetails = {city:this.routedetails.departureLocation.name,
      time:this.busdepauturetime,
      date:this.traveldate
    }
    myBooking.arrivalDetails = {city:this.routedetails.arrivalLocation.name,
      time:this.busarrivaltime,
      date:this.traveldate
    }
    myBooking.duration = this.routedetails.duration;
    myBooking.isBusinessTravel = this.isbuisnesstravel;
    myBooking.isInsurance = this.isinsurance;
    myBooking.isCovidDonated = this.iscoviddonated;
    this.busservice.addbusmongo(myBooking).subscribe({
      next:()=>{
        this.router.navigate(['/profile'])
      },
      error:(error)=>{
        alert(error?.error?.error || 'Booking failed. Please login and try again.')
      }
    })
}
}
