import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Firestore, collection, addDoc,getDoc,getDocs,doc,where,query } from '@angular/fire/firestore';
import { ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
@Component({
  selector: 'app-registration',
  templateUrl: './registration.page.html',
  styleUrls: ['./registration.page.scss'],
  standalone: false,
})
export class RegistrationPage {
  registrationForm!: FormGroup;
  mytoast :any;

  constructor( private formbuilder :FormBuilder, private firestore:Firestore, private toast: ToastController,private router: Router) { 

    //validating for the form fields
    this.registrationForm = this.formbuilder.group({
      idnumber:['',[Validators.minLength(6),Validators.required]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      username: ['', Validators.required],
      location: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }
  async registerUser(){

    if(this.registrationForm.valid){
      try {
        //id number from the form is used to create a unique user id
        const idnumber = this.registrationForm.value.idnumber;
      // Set the user type to 'recycler'
        const userType = 'recycler'; 
        const userData = {
          ...this.registrationForm.value,
          userType: userType,
           // Set the initial user status to 'disapproved' 
          userStatus: 'approved',
        };
        
       // 'users' is the Firestore collection/table name 
       const databaseInstance = collection(this.firestore, 'users'); 
       // prepare querry to Check if the ID number already exists in the database
       const idnumberQuery = query(databaseInstance, where('idnumber', '==', idnumber)); 
       //execute the query to check if the ID number already exists
       const querySnapshot = await getDocs(idnumberQuery);

       if (!querySnapshot.empty) {
        
        this.showMessage('ID number already exists. Please use a unique ID number.');
        return;
      }else{

          //get a document reference as you add user into database so to verify
       const DocumentRefference= await addDoc(databaseInstance, userData);


       // Fetch the newly created user document to verify registration
     const userDoc = await getDoc(doc(this.firestore, 'users', DocumentRefference.id));

    if (userDoc.exists()) {
      const registeredUser = { id: userDoc.id, ...userDoc.data() };

      console.log('Registration successful! User data:', registeredUser);
      this.showMessage('Registration successful!');
      this.registrationForm.reset();
    } else {
      console.log('User registration failed: Document does not exist.');
      this.showMessage('Registration failed. Please try again.');
    }
      }

      } catch (error) {
        console.error('ERROR Registering a user:', error);
        this.showMessage('ERROR Registering a user: '+error);

      }
    } else {
    
      this.showMessage('Please fill out all required fields correctly.');
    }
  }
 //for cancelling the registration form
 back(){
  this.registrationForm.reset();
  this.showMessage('Registration cancelled.');
  this.router.navigateByUrl('after-splash');
}
// this is a construction of a toast as a message display component 
showMessage(message:string){
this.mytoast = this.toast.create({
  message: message,
  duration:3000,
  position:'top',
}).then((toastData) => {
  console.log(toastData);
  toastData.present();
});

  }

}
