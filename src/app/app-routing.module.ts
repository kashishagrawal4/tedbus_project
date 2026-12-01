import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LandingPageComponent } from './Component/landing-page/landing-page.component';
import { SelectbusPageComponent } from './Component/selectbus-page/selectbus-page.component';
import { PaymentPageComponent } from './Component/payment-page/payment-page.component';
import { ProfilePageComponent } from './Component/profile-page/profile-page.component';
import { CommunityComponent } from './Component/community/community.component';
import { RoutePlannerComponent } from './Component/route-planner/route-planner.component';
import { NotificationsComponent } from './Component/notifications/notifications.component';
import { AdminComponent } from './Component/admin/admin.component';
const routes: Routes = [
  {path: '',component:LandingPageComponent},
  {path: 'select-bus',component:SelectbusPageComponent},
  {path:'payment',component:PaymentPageComponent},
  {path:'profile',component:ProfilePageComponent},
  {path:'community',component:CommunityComponent},
  {path:'community/:id',component:CommunityComponent},
  {path:'planner',component:RoutePlannerComponent},
  {path:'notifications',component:NotificationsComponent},
  {path:'admin',component:AdminComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
