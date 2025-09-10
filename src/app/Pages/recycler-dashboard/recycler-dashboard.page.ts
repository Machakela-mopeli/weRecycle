import { Component } from '@angular/core';
import { Firestore,collection,doc,getDocs,updateDoc,addDoc,deleteDoc, query,orderBy,limit } from '@angular/fire/firestore';
import { RegistrationPage } from '../registration/registration.page';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {  where } from 'firebase/firestore';
import { Geolocation } from '@awesome-cordova-plugins/geolocation/ngx';
import { Router } from '@angular/router';
import { LoginPage } from '../login/login.page';

@Component({
  selector: 'app-recycler-dashboard',
  templateUrl: './recycler-dashboard.page.html',
  styleUrls: ['./recycler-dashboard.page.scss'],
  standalone: false,
  providers: [Geolocation],
})
export class RecyclerDashboardPage  {
// for the username on the header
  username:String ='';

  //FORMS
  feedbackForm!: FormGroup;
  profileForm!: FormGroup;
  //to display sections
  isActive :boolean= false;
  //take a selected type of material from recling center database
  selectedMaterialType: string = ''; 


  //ION MODAL VARIABLES
  isModalOpen = false;
  currentFunction ='';
  modalTitle ='';
  isLoading = false;

  //ARRAYS
  events: any[] = [];
  userFeedback: any[] = [];
  guidelines: any[] = [];
  recyclingCenters: any[] = []; 
  filteredRecyclingCenters: any[] = []; 
  userRecyclingRequests: any[] = [];
  approvedRecyclingRequests: any[] = [];
  frequentLocations: any[] = [];

  constructor(private router:Router,private geolocation: Geolocation, private firestore: Firestore, private regPage: RegistrationPage,private formbuilder:FormBuilder) {
   
    //display the username on the header
    this.displayUsername();

    //feedback validation
    this.feedbackForm = this.formbuilder.group({
      message: ['', Validators.required],
    });
    
    this.profileForm = this.formbuilder.group({
      username:['',Validators.required],
      password:['',[Validators.required,Validators.minLength(6)]],
      email:['', [Validators.required, Validators.email]],
      userStatus:['',Validators.required]
    });

   }

  //display username
 async displayUsername(){
try {
  
    const dbinstance = collection(this.firestore, 'users');
    const searchquery = query(dbinstance,where('idnumber','==',LoginPage.IDNumber));
    const results = await getDocs(searchquery);

    if(results){
      const documentRef = results.docs[0];
      const realinfo = documentRef.data();

      this.username = realinfo['username'];

    }else{
      this.regPage.showMessage('No record was found')
    }
} catch (error) {
  this.regPage.showMessage('Error: '+error);
}

  }
//open modal
  openModal(functionType:string){
    try {
      this.isModalOpen = true;
    this.currentFunction = functionType;
  
    switch (functionType) {
      case 'recyclingCenter':
        this.modalTitle = "Recycling Center's Menu";
        this.fetchRecyclingCenters();
        break;
      case 'recyclingrequests':
        this.modalTitle = 'Recycling Requests';
        this.fetchUserRecyclingRequests();
        break;
      case 'guidelines':
        this.modalTitle = 'Guidelines';
        this.displayGuidelines();
        break;
        case 'sustainabilitytips':
        this.modalTitle = 'Sustainability Tips';
        break;
      case 'events':
        this.modalTitle = 'Events';
        this.displayEvents();
        break;

      case 'FeedBack':
        this.modalTitle = 'Feedback Menu';
        this.displayUserFeedback();
        break;

        case 'profile':
          this.modalTitle = 'profile';
  
          break;
      case 'frequentLocations':
        this.modalTitle =' Frequently accessed locations';
        this.fetchFrequentLocations();
        break;  
        
      default:
        this.modalTitle = '';
    }
    } catch (error) {
      console.log('Error opening modal:', error);
    }
    
  }
  //close the modal
  closeModal(){
    this.isModalOpen = false;
    this.currentFunction = '';
    this.isActive = false;
  }

 
//display events
async displayEvents() {
  try {
    this.isActive = true;
    const dbInstance = collection(this.firestore, 'events');
    const querySnapshot = await getDocs(dbInstance);

    this.events = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Events:', this.events);
  } catch (error) {
    console.error('Error fetching events:', error);
  }
}
//close displays
closeDisplayEvents() {

  this.isActive = false;
}
//give feedback or recommendation
async sendFeedback() {
  if (this.feedbackForm.valid) {
    const feedbackData = {

      ... this.feedbackForm.value,
       userID:LoginPage.IDNumber,
       reply:'no reply',

    }

    try {
      const dbInstance = collection(this.firestore, 'feedback');
      const querryResults= await addDoc(dbInstance, feedbackData);

      if(querryResults){

       this.regPage.showMessage('Comment has successfully being send');
       this.feedbackForm.reset();
      console.log('Feedback sent successfully:', feedbackData);

      }else{
        this.regPage.showMessage('System failer: Failed to send a command');
      }
        
      
    } catch (error) {
      console.error('Error sending feedback:', error);
    }
  } else {
    console.log('Feedback form is invalid');
  }
}
//see my feedback
async displayUserFeedback() {
  try {
    this.isActive = true;
    const dbInstance = collection(this.firestore, 'feedback');
    const feedbackQuery = query(dbInstance, where('userID', '==', LoginPage.IDNumber));
    const querySnapshot = await getDocs(feedbackQuery);

    this.userFeedback = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('User Feedback:', this.userFeedback);
  } catch (error) {
    console.error('Error fetching user feedback:', error);
    this.regPage.showMessage('Error fetching feedback: ' + error);
  }
}

//delete my feedback
async deleteFeedback(feedbackId: string) {
  try {
    const feedbackDocRef = doc(this.firestore, 'feedback', feedbackId);
   await deleteDoc(feedbackDocRef);
     //deleted feedback from the local array
    this.userFeedback = this.userFeedback.filter((feedback) => feedback.id !== feedbackId);

    this.regPage.showMessage('Feedback deleted successfully');
    console.log('Feedback deleted successfully:', feedbackId);
   
  } catch (error) {
    console.error('Error deleting feedback:', error);
    this.regPage.showMessage('Error deleting feedback: ' + error);
  }
}

//display guidelines
async displayGuidelines() {
  try {
    const dbInstance = collection(this.firestore, 'guidelines');
    const querySnapshot = await getDocs(dbInstance);

    this.guidelines = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Guidelines:', this.guidelines);
  } catch (error) {
    console.error('Error fetching guidelines:', error);
    this.regPage.showMessage('Error fetching guidelines: ' + error);
  }
}
//operations on recycling centers And sending requests to recycle

//displaying all available recycling centers
async fetchRecyclingCenters() {
  try {
    const dbInstance = collection(this.firestore, 'RecyclingCenters');
    const querySnapshot = await getDocs(dbInstance);

    this.recyclingCenters = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    // all centers
    this.filteredRecyclingCenters = [...this.recyclingCenters];
    
  } catch (error) {
    console.error('Error fetching recycling centers:', error);
  }
}

//filter the locations
filterRecyclingCenters() {
  if (this.selectedMaterialType) {
    this.filteredRecyclingCenters = this.recyclingCenters.filter(
      (center) => center.materialType.toLowerCase() === this.selectedMaterialType.toLowerCase()
    );
  } else {
    this.filteredRecyclingCenters = [...this.recyclingCenters];
  }
}
//navigate to the location of the recycling 
navigateToLocation(coordinates: string, location: string) {
  try {
    const finalCoordinates = coordinates.trim();
   // const [lat, lon] = finalCoordinates.split(',').map(Number);

    const url = `https://www.google.com/maps/dir/?api=1&destination=${finalCoordinates}&travelmode=driving`;
    window.open(url, '_blank'); // Open in a new tab

     // Update the frequent locations
     this.updateFrequentLocation(location, finalCoordinates);


  } catch (error) {
    console.error('Error navigating to location:', error);
    this.regPage.showMessage('Error navigating to location: ' + error);
  }
}

//RECICLING REQUESTS
//recycling request
async recycle(center: any) {

  const recyclingRequest = {
    userId: LoginPage.IDNumber, 
    materialType: center.materialType,
    location: center.location,
    coordinates: center.coordinates,
    status: 'not approved',
    // Current date in YYYY-MM-DD format
    date: new Date().toISOString().split('T')[0], 
  };

  try {
    const dbInstance = collection(this.firestore, 'RecyclingRequests');
    const docRef = await addDoc(dbInstance, recyclingRequest);

    if (docRef) {
      console.log('Recycling request added successfully:', recyclingRequest);
      this.regPage.showMessage('Recycling request submitted successfully.');
    } else {
      this.regPage.showMessage('Failed to submit recycling request.');
    }
  } catch (error) {
    console.error('Error submitting recycling request:', error);
    this.regPage.showMessage('Error submitting recycling request: ' + error);
  }
}
//display requests
async fetchUserRecyclingRequests() {
  try {
    const dbInstance = collection(this.firestore, 'RecyclingRequests');
    const recyclingRequestsQuery = query(dbInstance, where('userId', '==', LoginPage.IDNumber));
    const querySnapshot = await getDocs(recyclingRequestsQuery);

    if(querySnapshot){
    this.userRecyclingRequests = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    console.log('User Recycling Requests:', this.userRecyclingRequests);
  }else{
    this.regPage.showMessage("No requests made yet");
  }
  } catch (error) {
    console.error('Error fetching recycling requests:', error);
    this.regPage.showMessage('Error fetching recycling requests: ' + error);
  }
}
//delete recycling request record
async deleteRecyclingRequest(requestId: string) {
  try {
    const DocRef = doc(this.firestore, 'RecyclingRequests', requestId);
   await deleteDoc(DocRef);
     
  
    this.userRecyclingRequests = this.userRecyclingRequests.filter((request) => request.id !== requestId);

    this.regPage.showMessage('Recycling request deleted successfully.');
  
    
  } catch (error) {
    console.error('Error deleting recycling request:', error);
    this.regPage.showMessage('Error deleting recycling request: ' + error);
  }
}
//fetch user history on profile
async fetchRecyclingHistory() {
  try {
    
    if(this.isActive == false){
    this.isActive = true;
    const dbInstance = collection(this.firestore, 'RecyclingRequests');
    const historyQuery = query(dbInstance, where('userId', '==', LoginPage.IDNumber), where('status', '==', 'approved'));
    const querySnapshot = await getDocs(historyQuery);
    
   if(querySnapshot.empty){
    this.regPage.showMessage(" No approved rquest yet!!!!")
   }else{
    this.approvedRecyclingRequests = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  }
}else {

    this.isActive = false;
  }
  } catch (error) {
    console.error('Error fetching recycling history:', error);
    this.regPage.showMessage('Error fetching recycling history: ' + error);
  }

}
out() {
  try {
    
    this.router.navigate(['/login']); 

    this.regPage.showMessage('Logged out successfully.');
  } catch (error) {
    console.error('Error during logout:', error);
    this.regPage.showMessage('Error during logout: ' + error);
  }
}

// detailes on profile
async fetchUserProfile() {
  try {
    this.isActive=true;
        const dbInstance = collection(this.firestore, 'users');
        const searchQuery = query(dbInstance, where('idnumber', '==', LoginPage.IDNumber));
        const querySnapshot = await getDocs(searchQuery);
        const userDocument = querySnapshot.docs[0];
        const userData = userDocument.data();

       this.profileForm.patchValue({
        username: userData['username'] || '',
        email: userData['email'] || '',
        password: userData['password'] || '',
        userStatus: userData['userStatus'] || '',
      });
      
  } catch (error) {
    console.error('Error fetching user profile:', error);
    this.regPage.showMessage('Error fetching user profile: ' + error);
  }
}

//update details
async updateUserProfile() {
  try {

    const username = this.profileForm.get('username')?.value.trim();
    const password = this.profileForm.get('password')?.value.trim();
    const email = this.profileForm.get('email')?.value.trim();
    const userStatus = this.profileForm.get('userStatus')?.value.trim();
    const dbInstance = collection(this.firestore, 'users');

    const searchQuery = query(dbInstance, where('idnumber', '==', LoginPage.IDNumber));
    const querySnapshot = await getDocs(searchQuery);

        // Get the first document from the query results
        const userDocument = querySnapshot.docs[0];
        // Reference to the document
        const userDocRef = userDocument.ref; 
    
        // Update the user document with the new values
        await updateDoc(userDocRef, {
          username: username,
          password: password,
          email: email,
          userStatus: userStatus,
        });
    
        console.log('User updated successfully.');
        this.regPage.showMessage('User updated successfully.');
        this.profileForm.reset();

  } catch (error) {
    console.error('Error updating user profile:', error);
    this.regPage.showMessage('Error updating user profile: ' + error);
  }
}
//frequently visited locations
async fetchFrequentLocations() {
  try {
    const dbInstance = collection(this.firestore, 'FrequentLocations');
    const locationsQuery = query(dbInstance, where('userId', '==', LoginPage.IDNumber), orderBy('accessCount', 'desc'), limit(5));
    const querySnapshot = await getDocs(locationsQuery);

    this.frequentLocations = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Frequent Locations:', this.frequentLocations);
  } catch (error) {
    console.error('Error fetching frequent locations:', error);
    this.regPage.showMessage('Error fetching frequent locations: ' + error);
  }
}

async updateFrequentLocation(location: string, coordinates: string) {
  try {
    const dbInstance = collection(this.firestore, 'FrequentLocations');
    const locationQuery = query(dbInstance, where('userId', '==', LoginPage.IDNumber), where('coordinates', '==', coordinates));
    const querySnapshot = await getDocs(locationQuery);

    if (!querySnapshot.empty) {

      // Location exists, update the access count
      const locationDocRef = querySnapshot.docs[0].ref;
      const currentData = querySnapshot.docs[0].data();
      await updateDoc(locationDocRef, { accessCount: currentData['accessCount'] + 1 });

    } else {
      // Location doesn't exist, add it
      await addDoc(dbInstance, {
        userId: LoginPage.IDNumber,
        location,
        coordinates,
        accessCount: 1,
      });
    }
  } catch (error) {
    console.error('Error updating frequent location:', error);
  }
}
}


