import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Firestore, collection, addDoc,getDoc,getDocs,doc,where,query } from '@angular/fire/firestore';
import { RegistrationPage } from '../registration/registration.page';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage{

  loginForm!:FormGroup;
  options=[
    { value: 'admin', label:'Admin'},
    { value: 'recycler', label:'Recycler'},
  ];
  
  public static IDNumber:Number = 0;
    constructor(private formBuilder:FormBuilder ,private router:Router,private firestore:Firestore ,private toast:RegistrationPage ) { 
  
      this.loginForm = this.formBuilder.group({
              username:['',Validators.required],
              password:['',[Validators.required,Validators.minLength(6)]],
              usertype:['',Validators.required]
      });
    }
  
    //declaration and assignment  of admin credentials
    adminUsername = 'admin';
    adminPassword = 'admin@123';
  
  
  async login(){
  
    try {
      
      if(!this.loginForm.valid){
  
         this.toast.showMessage('kindly fill all fields');
  
   }else{
  
    // Get the values from the form
    const username: string = this.loginForm.get('username')?.value.trim();
    const password: string = this.loginForm.get('password')?.value.trim();
    const usertype: string = this.loginForm.get('usertype')?.value.trim().toLowerCase();
  
    if (usertype == 'admin') {
  
      //to be deleted later as it was made for debugging purposes
      ///console.log('selected usertype: '+usertype,"Username: "+username,"password: "+password);
      //this.toast.showMessage(' admin logged in');
  
  //loging in as an admin
      if (username === this.adminUsername && password === this.adminPassword) {
  
        this.toast.showMessage('Admin logged in successfully');
        this.loginForm.reset();
        this.router.navigate(['./dashboard']);
  
      } else {
  
        this.toast.showMessage('Invalid admin credentials');
      }
  
      //recycler spinner
    } else if(usertype == 'recycler') {
  
      //be deleted later as its made for debugging
      //console.log('Recycler in the damn building');
  
      // 'users' is the Firestore collection/table name 
      const databaseInstance = collection(this.firestore, 'users'); 
      const loginQuery = query(databaseInstance, where('username', '==', username),
      where('password','==',password));
  
      //execute querry also keeping results in a variable
      const QuerrySnapshot = await getDocs(loginQuery);
  
      if (QuerrySnapshot.empty) {
  
        this.toast.showMessage('Invalid credentials');
  
      } else {
  
        // Fetch the current user document from database
        const userDoc = QuerrySnapshot.docs[0];
  
        //fetch current user's data
        const currentUser = userDoc.data();
  
        //save spaecific data for later use
       const identityNumber = currentUser['idnumber'];
       const userStatus = currentUser['userStatus'];
       
       //user is going to use this id to see every activity that belongs to them
       LoginPage.IDNumber = identityNumber;
  
      if(userStatus.toLowerCase().trim()=='approved'){
  
         console.log('Login successful! User data:', currentUser);
        this.toast.showMessage('Login successful!');
        this.loginForm.reset();
        this.router.navigate(['./recycler-dashboard']);
  
      }else{
  
        this.toast.showMessage('Admin has not yet approved you');
  
      }
  
      }
  
    } 
  
  }
  
    } catch (error) {
      console.log("ERROR: "+error);
      this.toast.showMessage("ERROR: "+error);
    }
  
  
  
  }
  
  goBack(){
  this.router.navigate(['./after-splash']);
  }
  
}
