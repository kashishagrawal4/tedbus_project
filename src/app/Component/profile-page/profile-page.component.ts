import { ActivatedRoute } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { BusService } from '../../service/bus.service';
import { ApiService } from '../../service/api.service';

@Component({
  selector: 'app-profile-page',
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.css'
})
export class ProfilePageComponent implements OnInit{
  selecteditem:string='trips';
  currentcustomer:any=null
  mytrip:any[]=[]
  activity:any=null
  message:string=''
  constructor(
  private busbooking: BusService,
  private api: ApiService,
  private route: ActivatedRoute
) {}

  handlelistitemclick(selected:string):void{
    this.selecteditem=selected
    if(selected==='activity') this.loadActivity()
  }
  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
  const section = params['section'];

  if (['trips', 'activity', 'profile', 'wallet'].includes(section)) {
    this.selecteditem = section;
  }
});
    if(!this.api.loggedIn) return
    this.currentcustomer=this.api.user
    this.loadTrips()
    this.api.get('me').subscribe({next:(user)=>this.currentcustomer=user, error:()=>{}})
    this.loadActivity()
  }
  loadTrips():void{
    this.busbooking.getbusmongo(this.currentcustomer._id).subscribe({
      next:(trips:any)=>this.mytrip=trips,
      error:(e)=>this.message=this.api.message(e)
    })
  }
  loadActivity():void{
    if(!this.api.loggedIn) return
    this.api.get('me/activity').subscribe({next:(a)=>this.activity=a, error:(e)=>this.message=this.api.message(e)})
  }
}
