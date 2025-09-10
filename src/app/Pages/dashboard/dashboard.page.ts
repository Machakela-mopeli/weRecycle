import { Component} from '@angular/core';
import { Firestore,collection,doc,getDocs,updateDoc,addDoc,deleteDoc } from '@angular/fire/firestore';
import { RegistrationPage } from '../registration/registration.page';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { query, where } from 'firebase/firestore';
import { Geolocation } from '@awesome-cordova-plugins/geolocation/ngx';
import { Router } from '@angular/router';

//map imports
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import { fromLonLat, toLonLat } from 'ol/proj';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Style from 'ol/style/Style';
import Icon from 'ol/style/Icon';


@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false,
  providers: [Geolocation],
})
export class DashboardPage {

  isModalOpen = false;
  currentFunction ='';
  modalTitle ='';
  isLoading = false;

  //numbers of requests for dashboard
  recyclingRequests=' ';
  //number of recycling centers
  numberOfRecyclingCenters='';
  //
  numberOfRecyclers='';
   
  //forms
  searchEditRecycler!:FormGroup;
  eventForm!:FormGroup;
  recyclerCenterForm!: FormGroup;

  //recyclers from database
  users! :any [];
  events!: any[];
  recyclingCenters: any[] = [];
  guidelineForm!: FormGroup;
  guidelines: any[] = []; 
  editingGuidelineId: string | null = null; 
  feedbackArray: any[] = [];
  notApprovedRequests: any[] = [];

 

  //allow to see display or disallow
  isActive :boolean = false;
  isEditing: boolean = false; 
   //map variables
  isMapModalOpen = false; 
  selectedCoordinates:string = '';
  address: any;
  map: any; 
  markerLayer: any; 


  constructor(private router:Router,private geolocation: Geolocation, private firestore: Firestore, private regPage: RegistrationPage,private formbuilder:FormBuilder) { 
      this.getNumberOfUsers();
      this.getNumberOfRecyclingCenters();
      this.getNumberOfRecyclingRequest();
       //search and edit form validation
      this.searchEditRecycler = this.formbuilder.group({

        username:['',Validators.required],
        password:['',[Validators.required,Validators.minLength(6)]],
        email:['', [Validators.required, Validators.email]],
        idnumber:['',[Validators.required,Validators.minLength(6)]],
        userStatus:['',Validators.required]

      });

      //event form validation
      this.eventForm = this.formbuilder.group({
      eventName: ['', Validators.required],
      description: ['', Validators.required],
      location: ['', Validators.required],
      date: ['', Validators.required],
      time: ['', Validators.required],
    });

    //guidelines
    this.guidelineForm = this.formbuilder.group({
      objectName: ['', Validators.required],
      preparation: ['', Validators.required],
      sort: ['', Validators.required],
      dispose: ['', Validators.required],
    });

    // Initialize the Recycler Center form
    this.recyclerCenterForm = this.formbuilder.group({
      centerName: ['', Validators.required],
      materialType: ['', Validators.required],
      location: ['', Validators.required],
      coordinates: ['', Validators.required],
      workingHours: ['', Validators.required],
    });
    //END OF A CONSTRUCTOR
    }
  
  openModal(functionType:string){
    try {
      this.isModalOpen = true;
    this.currentFunction = functionType;
  
    switch (functionType) {
      case 'recyclingCenter':
        this.modalTitle = "Recycling Center's Menu";
        
        break;
      case 'recyclersMenu':
        this.modalTitle = 'Recyclers Menu';
        break;

      case 'recyclingRequests':
        this.modalTitle = 'Recycling Requests';
        this.fetchNotApprovedRequests();
        break;
      case 'guidelines':
        this.modalTitle = 'Guidelines';
        break;
        case 'sustainabilitytips':
        this.modalTitle = 'Sustainability Tips';
        break;
      case 'events':
        this.modalTitle = 'Events';
        break;
      case 'FeedBack':
        this.modalTitle = 'Feedback Menu';
        this.displayFeedback();
        break;
      default:
        this.modalTitle = '';
    }
    } catch (error) {
      console.log('Error opening modal:', error);
    }
    
  }
  
  closeModal(){
    this.isModalOpen = false;
    this.currentFunction = '';
  }
//displaying all recyclers
async displayUsers(){
  try {
    this.isActive = true;
    
    // create a database instance
    const dbInstance = collection(this.firestore, 'users');
    //create a querry to get the users & execute it
    const query = await getDocs(dbInstance);
//add retrieved data into the database
this.users = query.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));

  } catch (error) {
    console.log("Error fetching users: ",error);
    this.regPage.showMessage("Error fetching users: "+error);
  }
}

//search for a user to edit
async searchUser() {
  try {
    // Validate the form and get the ID number
    const idnumber = this.searchEditRecycler.get('idnumber')?.value;
    console.log('Searching for ID number:', idnumber);

    if (!idnumber) {
      this.regPage.showMessage('Please enter a valid ID number to search.');
      return;
    }

    // Create a Firestore collection reference
    const dbInstance = collection(this.firestore, 'users');

    // Create a query to search for the user by ID number
    const searchQuery = query(dbInstance, where('idnumber', '==', idnumber));
    const querySnapshot = await getDocs(searchQuery);

    // Debugging: Log the query results
    console.log('Query results:', querySnapshot.docs.map(doc => doc.data()));

    // Check if any documents were found
    if (querySnapshot.empty) {
      this.regPage.showMessage('No user found with the provided ID number.');
      return;
    }

    // Get the first document from the query results
    const userDocument = querySnapshot.docs[0];
    const userData = userDocument.data();

    // Debugging: Log the retrieved user data
    console.log('User data retrieved:', userData);

    // Populate the form with the retrieved data
    this.searchEditRecycler.patchValue({
      username: userData['username'] || '',
      idnumber: userData['idnumber'] || '',
      email: userData['email'] || '',
      password: userData['password'] || '',
      userStatus: userData['userStatus'] || '',
    });

    this.regPage.showMessage('User data loaded successfully.');
  } catch (error) {
    console.error('Error searching for user:', error);
    this.regPage.showMessage('Error searching for user: ' + error);
  }
}
//edit searched users
async updateRecycler() {
  try {
    // Validate the form
    if (!this.searchEditRecycler.valid) {
      this.regPage.showMessage('Please fill in all required fields correctly.');
      return;
    }

    // Get the form values
    const username = this.searchEditRecycler.get('username')?.value.trim();
    const idnumber = this.searchEditRecycler.get('idnumber')?.value;
    const password = this.searchEditRecycler.get('password')?.value.trim();
    const email = this.searchEditRecycler.get('email')?.value.trim();
    const userStatus = this.searchEditRecycler.get('userStatus')?.value.trim();

    //console.log('Updating user with ID number:', idnumber);
    // Create a Firestore collection reference
    const dbInstance = collection(this.firestore, 'users');

    // Create a query to find the user by ID number
    const searchQuery = query(dbInstance, where('idnumber', '==', idnumber));
    const querySnapshot = await getDocs(searchQuery);

    // Check if the user exists
    if (querySnapshot.empty) {
      this.regPage.showMessage('No user found with the provided ID number.');
      return;
    }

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
    this.searchEditRecycler.reset();
  } catch (error) {
    console.error('Error updating user:', error);
    this.regPage.showMessage('Error updating user: ' + error);
  }
}
//number of recyclers
async getNumberOfUsers() {
  try {
    // Create a Firestore collection reference
    const dbInstance = collection(this.firestore, 'users');

    // Fetch all documents in the 'users' collection
    const querySnapshot = await getDocs(dbInstance);

    // Count the number of documents
    const numberOfUsers = querySnapshot.size;

    // Debugging: Log the number of users
    console.log('Number of users:', numberOfUsers);

    // Update the numberOfRecyclers property
    this.numberOfRecyclers = numberOfUsers.toString();
  } catch (error) {
    console.error('Error fetching the number of users:', error);
    this.regPage.showMessage('Error fetching the number of users: ' + error);
  }
}

// Add a new event
async addEvent() {
  if (this.eventForm.valid) {
    const eventData = this.eventForm.value;

    try {
      // Add the event to Firestore
      const dbInstance = collection(this.firestore, 'events');
      const query = await addDoc(dbInstance, eventData);

      if(query) {
      // Reset the form
      this.eventForm.reset();
      this.regPage.showMessage('Event added successfully.');
      console.log('Event added successfully:', eventData);
      
    }
    } catch (error) {
      console.error('Error adding event:', error);
    }
  }
}
//display events
async loadEvents() {
  try {
    this.isActive = true;
    const dbInstance = collection(this.firestore, 'events');
    const querySnapshot = await getDocs(dbInstance);

    // Map the documents to an array of event objects and their Get the document ID
    this.events = querySnapshot.docs.map((doc) => ({
      id: doc.id, 
      ...doc.data(),
    }));

    console.log('Events', this.events);
  } catch (error) {
    console.error('Error:', error);
    this.regPage.showMessage('Error loading events: ' + error);
  }
}
//delete event
// Delete a specific event
async deleteEvent(eventId: string) {
  try {
    const eventDocRef = doc(this.firestore, 'events', eventId); // Reference to the specific event document
    await deleteDoc(eventDocRef);

    // Remove the event from the local array
    this.events = this.events.filter((event) => event.id !== eventId);

    this.regPage.showMessage('Event deleted successfully.');
    console.log('Event deleted successfully:', eventId);
  } catch (error) {
    console.error('Error deleting event:', error);
    this.regPage.showMessage('Error deleting event: ' + error);
  }
}

// Add or update a guideline
async submitGuideline() {
  if (this.guidelineForm.valid) {
    const guidelineData = this.guidelineForm.value;

    try {
      if (this.isEditing && this.editingGuidelineId) {
        // Update existing guideline
        const guidelineDocRef = doc(this.firestore, 'guidelines', this.editingGuidelineId);
        await updateDoc(guidelineDocRef, guidelineData);

        // Update the local array
        const index = this.guidelines.findIndex((g) => g.id === this.editingGuidelineId);
        if (index !== -1) {
          this.guidelines[index] = { id: this.editingGuidelineId, ...guidelineData };
        }

        console.log('Guideline updated successfully:', guidelineData);
      } else {
        // Add a new guideline
        const dbInstance = collection(this.firestore, 'guidelines');
        const docRef = await addDoc(dbInstance, guidelineData);

        // Add the new guideline to the local array
        this.guidelines.push({ id: docRef.id, ...guidelineData });

        console.log('Guideline added successfully:', guidelineData);
      }

      // Reset the form and editing state
      this.guidelineForm.reset();
      this.isEditing = false;
      this.editingGuidelineId = null;
    } catch (error) {
      console.error('Error submitting guideline:', error);
    }
  } else {
    console.log('Please fill in all required fields.');
  }
}
//display guidelines
async displayGuidelines() {
  try {
    this.isActive = true;
    const dbInstance = collection(this.firestore, 'guidelines');
    const querySnapshot = await getDocs(dbInstance);
  if(querySnapshot.empty) {
      this.regPage.showMessage('No guidelines found.');
      return;
    }
    this.guidelines = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Guidelines loaded:', this.guidelines);
  } catch (error) {
    console.error('Error loading guidelines:', error);
  }
}

// Edit a guideline
editGuideline(guideline: any) {
  this.isEditing = true;
  this.editingGuidelineId = guideline.id;

  // display contents on the form
  this.guidelineForm.patchValue({
    objectName: guideline.objectName,
    preparation: guideline.preparation,
    sort: guideline.sort,
    dispose: guideline.dispose,
  });
}

//HANDLING THE CENTERS WITH THE OPEN LAYER MAP
// NOTE: npm install ol

//handling an ion modal that will display the map
openMapModal() {
  this.isMapModalOpen = true;
  setTimeout(() => this.initializeMap(), 100); // Initialize the map after the modal opens
}
closeMapModal() {
  this.isMapModalOpen = false;
}
async fetchAddress(latitude: number, longitude: number): Promise<string | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
    );
    const data = await response.json();

    if (data && data.display_name) {
      console.log('Fetched Address:', data.display_name);
      return data.display_name; // Return the address
    } else {
      console.warn('No address found for the given coordinates.');
      return null;
    }
  } catch (error) {
    console.error('Error fetching address:', error);
    return null;
  }
}
//map initialization
initializeMap() {
  try {
    // Create a marker layer
    const markerSource = new VectorSource();
    this.markerLayer = new VectorLayer({
      source: markerSource,
      style: new Style({
        image: new Icon({
          anchor: [0.5, 1],
          src: 'https://openlayers.org/en/latest/examples/data/icon.png',
        }),
      }),
    });

    // Initialize the map
    this.map = new Map({
      target: 'map',
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
        this.markerLayer,
      ],
      view: new View({
        center: fromLonLat([27.4854, -29.3158]), // Default center (Maseru coordinates)
        zoom: 12,
      }),
    });

    // Add a click event to the map
    this.map.on('click',async (event: any) => {
      const coordinates = event.coordinate;

      // Transform coordinates from EPSG:3857 to EPSG:4326
      const [longitude, latitude] = toLonLat(coordinates);

      // Format the coordinates as "latitude,longitude"
      this.selectedCoordinates = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;

      console.log('Selected Coordinates:', this.selectedCoordinates);
      //address
      this.address = await this.fetchAddress(latitude, longitude);
      // Add a marker at the clicked location
      markerSource.clear(); // Clear existing markers
      const marker = new Feature({
        geometry: new Point(coordinates),
      });
      markerSource.addFeature(marker);
    });
  } catch (error) {
    console.error('Error initializing map:', error);
  }
}//display selected coordinate on the coodinates field in my form
saveCoordinates() {
  if (this.selectedCoordinates && this.address) {
    this.recyclerCenterForm.patchValue({ 
      location: this.address.toString() ||'no address found ', 
      coordinates: this.selectedCoordinates });
    this.regPage.showMessage('Location saved successfully.');
    this.closeMapModal();
  } else {
    this.regPage.showMessage('Please select a location on the map.');
  }
}

// Add a new recycling center
async submitRecyclerCenter(){

  try {

    if(this.recyclerCenterForm.valid){
    const userdata = this.recyclerCenterForm.value;
    const databaseInsance = collection(this.firestore, 'RecyclingCenters');4
    const query = await addDoc(databaseInsance,userdata);

    if (!query) {
      this.regPage.showMessage('Error: Failed to create a Center');
    } else {
      this.regPage.showMessage('Recycling center was created successfully');
      this.recyclerCenterForm.reset();
    }
  }else{
    this.regPage.showMessage('make sure to enter all fields')
  }
  } catch (error) {
    console.log('Error: ', error);
    
  }
  
}

/*
//navigate to google maps for location
getLocation(){

 try {
  const coordinates = '-29.318372,27.474573'; //maseru coordinates 
  const url = `https://www.google.com/maps?q=${coordinates}`;
  window.open(url, '_system'); // Opens the URL in the default maps app or browser
 
  } catch (error) {

    console.log('Error getting location:', error);
  
  }
}
*/

//number of recycling centres
async getNumberOfRecyclingCenters() {
  try {
    // Create a Firestore collection reference
    const dbInstance = collection(this.firestore, 'RecyclingCenters');

    // Fetch all documents in the 'RecyclingCenters' collection
    const querySnapshot = await getDocs(dbInstance);

    // Count the number of documents
    const numberOfCenters = querySnapshot.size;

    // Update the numberOfRecyclingCenters property
    this.numberOfRecyclingCenters = numberOfCenters.toString();

    console.log('Number of recycling centers:', numberOfCenters);
  } catch (error) {
    console.error('Error fetching the number of recycling centers:', error);
    this.regPage.showMessage('Error fetching the number of recycling centers: ' + error);
  }
}
//get number of recycling requests
async getNumberOfRecyclingRequest() {
  try {
    const dbInstance = collection(this.firestore, 'RecyclingRequests');
    const requestsQuery = query(dbInstance, where('status', '==', 'not approved'));
    const querySnapshot = await getDocs(requestsQuery);

    // Count the number of documents
    const numberOfRequest = querySnapshot.size;

    // Update the numberOfRecyclingCenters property
    this.recyclingRequests = numberOfRequest.toString();

    
  } catch (error) {
    console.error('Error fetching the number of recycling requests:', error);
    this.regPage.showMessage('Error fetching the number of recycling requests: ' + error);
  }
}
logout(){
  this.router.navigate(['/login']);
}

//display Recycling centers
async displayRecyclingCenters() {
  try {
    const dbInstance = collection(this.firestore, 'RecyclingCenters');
    const querySnapshot = await getDocs(dbInstance);

    if(this.isActive == false){

      this.isActive = true;
    this.recyclingCenters = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Recycling Centers:', this.recyclingCenters);
  }else{
    this.isActive = false;
  }
  } catch (error) {
    console.error('Error fetching recycling centers:', error);
  }
}

//delete recycling center
async deleteRecyclingCenter(centerId: string) {
  try {
    const centerDocRef = doc(this.firestore, 'RecyclingCenters', centerId);
    await deleteDoc(centerDocRef);

    // Remove the deleted center from the local array
    this.recyclingCenters = this.recyclingCenters.filter((center) => center.id !== centerId);

    console.log('Recycling center deleted successfully a center');
  } catch (error) {
    console.error('Error deleting recycling center');
  }
}
closeComponent(){
  this.isActive = false;
}
//feedback display
async displayFeedback() {
  try {
    const dbInstance = collection(this.firestore, 'feedback');
    const querySnapshot = await getDocs(dbInstance);

    this.feedbackArray = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log('Feedback List:', this.feedbackArray);
  } catch (error) {
    console.error('Error fetching feedback:', error);
    this.regPage.showMessage('Error fetching feedback: ' + error);
  }
}
//reply a feedback
async replyToFeedback(feedbackId: string, replyMessage: any) {
  try {
    const feedbackDocRef = doc(this.firestore, 'feedback', feedbackId);
    await updateDoc(feedbackDocRef, { reply: replyMessage });

    // Update the local feedback list
    const feedbackIndex = this.feedbackArray.findIndex((feedback) => feedback.id === feedbackId);
    if (feedbackIndex !== -1) {
      this.feedbackArray[feedbackIndex].reply = replyMessage;
    }

    this.regPage.showMessage('Reply sent successfully');
   
  } catch (error) {
    console.error('Error replying to feedback:', error);
    this.regPage.showMessage('Error replying to feedback: ' + error);
  }
}
//delete seen feedback
async deleteFeedback(feedbackId: string) {
  try {
    const feedbackDocRef = doc(this.firestore, 'feedback', feedbackId);
    await deleteDoc(feedbackDocRef);

    // Remove the deleted feedback from the local array
    this.feedbackArray = this.feedbackArray.filter((feedback) => feedback.id !== feedbackId);

    this.regPage.showMessage('Feedback deleted successfully');
    console.log('Feedback deleted successfully:', feedbackId);
  } catch (error) {
    console.error('Error deleting feedback:', error);
    this.regPage.showMessage('Error deleting feedback: ' + error);
  }
}

//delete all from feedback
async deleteAllFeedback() {
  try {
    const dbInstance = collection(this.firestore, 'feedback');
    const querySnapshot = await getDocs(dbInstance);

    const deleteAll = querySnapshot.docs.map((doc) => deleteDoc(doc.ref));
    await Promise.all(deleteAll);

    this.feedbackArray = []; // Clear the local feedback list

    this.regPage.showMessage('All feedback deleted successfully');
    console.log('All feedback deleted successfully');
  } catch (error) {
    console.error('Error deleting all feedback:', error);
    this.regPage.showMessage('Error deleting all feedback: ' + error);
  }
}

///RECYCLING REQUESTS
async fetchNotApprovedRequests() {
  try {
    const dbInstance = collection(this.firestore, 'RecyclingRequests');
    const requestsQuery = query(dbInstance, where('status', '==', 'not approved'));
    const querySnapshot = await getDocs(requestsQuery);

    this.notApprovedRequests = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    
    console.log('Not Approved Requests:', this.notApprovedRequests);
  } catch (error) {
    console.error('Error fetching not approved requests:', error);
    this.regPage.showMessage('Error fetching not approved requests: ' + error);
  }
}
//approve request
async approveRequest(requestId: string) {
  try {
    const requestDocRef = doc(this.firestore, 'RecyclingRequests', requestId);
    await updateDoc(requestDocRef, { status: 'approved' });

    this.notApprovedRequests = this.notApprovedRequests.filter((request) => request.id !== requestId);

    this.regPage.showMessage('Request approved successfully.');
    console.log('Request approved:', requestId);

  } catch (error) {
    console.error('Error approving request:', error);
    this.regPage.showMessage('Error approving request: ' + error);
  }
}

//disaaprove request
async disapproveRequest(requestId: string) {
  try {
    const requestDocRef = doc(this.firestore, 'RecyclingRequests', requestId);
    await updateDoc(requestDocRef, { status: 'not approved' });

    this.regPage.showMessage('Request disapproved successfully.');
    console.log('Request disapproved:', requestId);
  } catch (error) {
    console.error('Error disapproving request:', error);
    this.regPage.showMessage('Error disapproving request: ' + error);
  }
}
//delete Request
async deleteRequest(requestId: string) {
  try {
    const requestDocRef = doc(this.firestore, 'RecyclingRequests', requestId);
    await deleteDoc(requestDocRef);

    // Remove the deleted request from the local array
    this.notApprovedRequests = this.notApprovedRequests.filter((request) => request.id !== requestId);

    this.regPage.showMessage('Request deleted successfully.');
    console.log('Request deleted:', requestId);
  } catch (error) {
    console.error('Error deleting request:', error);
    this.regPage.showMessage('Error deleting request: ' + error);
  }
}
}


