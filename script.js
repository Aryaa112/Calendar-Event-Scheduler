let state = {
  currentDate: new Date(),
  view: "month",
  events: JSON.parse(localStorage.getItem("events")) || {},
  lastDeleted: null
};

let selectedDate = null;
let editingIndex = null;
let undoTimeout = null;

/* DAYS HEADER */
function renderDaysHeader() {
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const header = document.getElementById("daysHeader");
  header.innerHTML = "";

  days.forEach(day => {
    let div = document.createElement("div");
    div.innerText = day;
    header.appendChild(div);
  });
}

/* MAIN */
function renderCalendar() {
  document.getElementById("monthSelect").value = state.currentDate.getMonth();
  document.getElementById("yearSelect").value = state.currentDate.getFullYear();

  if (state.view === "month") renderMonth();
  else if (state.view === "week") renderWeek();
  else renderDay();
}

/* MONTH */
function renderMonth() {
  renderDaysHeader();
  const cal = document.getElementById("calendar");
  cal.innerHTML = "";
  cal.style.gridTemplateColumns = "repeat(7,1fr)";

  let m = state.currentDate.getMonth();
  let y = state.currentDate.getFullYear();

  let first = new Date(y,m,1).getDay();
  let days = new Date(y,m+1,0).getDate();

  for (let i=0;i<first;i++) cal.innerHTML += `<div></div>`;

  for (let d=1;d<=days;d++) {
    let date = `${y}-${m+1}-${d}`;
    cal.appendChild(createDayCell(d,date));
  }
}

/* WEEK */
function renderWeek() {
  renderDaysHeader();
  const cal = document.getElementById("calendar");
  cal.innerHTML = "";
  cal.style.gridTemplateColumns = "repeat(7,1fr)";

  let start = new Date(state.currentDate);
  start.setDate(start.getDate() - start.getDay());

  for (let i=0;i<7;i++) {
    let d = new Date(start);
    d.setDate(start.getDate()+i);

    let date = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
    cal.appendChild(createDayCell(d.getDate(),date));
  }
}

/* DAY */
function renderDay() {
  document.getElementById("daysHeader").innerHTML = "";
  const cal = document.getElementById("calendar");
  cal.innerHTML = "";
  cal.style.gridTemplateColumns = "1fr";

  let d = state.currentDate;
  let date = `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;

  cal.appendChild(createDayCell(d.getDate(),date));
}

/* CELL */
function createDayCell(day,dateStr) {
  let div = document.createElement("div");
  div.classList.add("day");

  let t = new Date();
  if (day===t.getDate() &&
      state.currentDate.getMonth()===t.getMonth() &&
      state.currentDate.getFullYear()===t.getFullYear()) {
    div.classList.add("today");
  }

  div.innerHTML = `<strong>${day}</strong>`;
  div.onclick = () => openModal(dateStr);

  let events = state.events[dateStr] || [];

  events.forEach((ev,i)=>{
    let e = document.createElement("div");
    e.classList.add("event",ev.category);
    e.innerText = ev.title;

    e.onclick = (event)=>{
      event.stopPropagation();
      openEditModal(dateStr,i);
    };

    div.appendChild(e);
  });

  return div;
}

/* MODAL */
function openModal(date) {
  selectedDate = date;
  editingIndex = null;

  document.getElementById("title").value="";
  document.getElementById("time").value="";
  document.getElementById("errorMsg").style.display="none";
  document.getElementById("deleteBtn").disabled=true;

  document.getElementById("modal").style.display="block";
}

function openEditModal(date,index){
  selectedDate=date;
  editingIndex=index;

  let ev = state.events[date][index];

  document.getElementById("title").value=ev.title;
  document.getElementById("time").value=ev.time;
  document.getElementById("category").value=ev.category;
  document.getElementById("errorMsg").style.display="none";

  document.getElementById("deleteBtn").disabled=false;
  document.getElementById("modal").style.display="block";
}

function closeModal(){
  document.getElementById("modal").style.display="none";
}

/* SAVE WITH VALIDATION */
function saveEvent(){
  let title=document.getElementById("title").value.trim();
  let time=document.getElementById("time").value;
  let category=document.getElementById("category").value;

  let error=document.getElementById("errorMsg");

  if(title===""){
    error.style.display="block";
    return;
  } else {
    error.style.display="none";
  }

  if(!state.events[selectedDate]) state.events[selectedDate]=[];

  if(editingIndex!==null){
    state.events[selectedDate][editingIndex]={title,time,category};
  } else {
    state.events[selectedDate].push({title,time,category});
  }

  updateStorage();
  closeModal();
  renderCalendar();
}

/* DELETE */
function deleteCurrentEvent(){
  deleteEvent(selectedDate,editingIndex);
  closeModal();
}

function deleteEvent(date,index){
  let ev = state.events[date][index];

  state.lastDeleted={event:ev,index,date};
  state.events[date].splice(index,1);

  showUndo();
  updateStorage();
  renderCalendar();

  undoTimeout=setTimeout(()=>state.lastDeleted=null,5000);
}

function showUndo(){
  let sb=document.getElementById("snackbar");
  sb.innerHTML=`Deleted <button onclick="undoDelete()">UNDO</button>`;
  sb.style.visibility="visible";
}

function undoDelete(){
  if(!state.lastDeleted) return;

  let {event,index,date}=state.lastDeleted;

  if(!state.events[date]) state.events[date]=[];
  state.events[date].splice(index,0,event);

  clearTimeout(undoTimeout);
  state.lastDeleted=null;

  document.getElementById("snackbar").style.visibility="hidden";

  updateStorage();
  renderCalendar();
}

/* STORAGE */
function updateStorage(){
  localStorage.setItem("events",JSON.stringify(state.events));
}

/* NAV */
document.getElementById("prev").onclick=()=>{
  if(state.view==="month") state.currentDate.setMonth(state.currentDate.getMonth()-1);
  else if(state.view==="week") state.currentDate.setDate(state.currentDate.getDate()-7);
  else state.currentDate.setDate(state.currentDate.getDate()-1);

  renderCalendar();
};

document.getElementById("next").onclick=()=>{
  if(state.view==="month") state.currentDate.setMonth(state.currentDate.getMonth()+1);
  else if(state.view==="week") state.currentDate.setDate(state.currentDate.getDate()+7);
  else state.currentDate.setDate(state.currentDate.getDate()+1);

  renderCalendar();
};

/* VIEW SWITCH */
function switchView(view){
  state.view=view;

  ["monthBtn","weekBtn","dayBtn"].forEach(id=>{
    document.getElementById(id).classList.remove("active-view");
  });

  document.getElementById(view+"Btn").classList.add("active-view");

  renderCalendar();
}

/* DROPDOWN */
function populateDropdowns(){
  let mSel=document.getElementById("monthSelect");
  let ySel=document.getElementById("yearSelect");

  let months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  months.forEach((m,i)=>{
    let o=document.createElement("option");
    o.value=i;
    o.text=m;
    mSel.appendChild(o);
  });

  for(let y=2000;y<=2100;y++){
    let o=document.createElement("option");
    o.value=y;
    o.text=y;
    ySel.appendChild(o);
  }
}

document.getElementById("monthSelect").onchange=function(){
  state.currentDate.setMonth(this.value);
  renderCalendar();
};

document.getElementById("yearSelect").onchange=function(){
  state.currentDate.setFullYear(this.value);
  renderCalendar();
};

/* INIT */
populateDropdowns();
document.getElementById("monthBtn").classList.add("active-view");
renderCalendar();