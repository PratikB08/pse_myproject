// js/student.js
import { auth, db, signOut, collection, query, where, onSnapshot, onAuthStateChanged, getDocs } from './firebase.js';

let studentClass = '';
let allTasks = [];

onAuthStateChanged(auth, async (user) => {
  if (user) {
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const userData = querySnapshot.docs[0].data();
      studentClass = userData.class;
      document.querySelector('.sidebar h2').textContent = userData.name;
      document.getElementById('class').textContent = studentClass;
      fetchTasks();
    }
  } else {
    window.location.href = 'index.html';
  }
});

window.logout = function() {
  signOut(auth).then(() => {
    window.location.href = 'index.html';
  });
};

function fetchTasks() {
  const tasksRef = collection(db, "tasks");
  const q = query(tasksRef, where("class", "==", studentClass));

  onSnapshot(q, (querySnapshot) => {
    allTasks = [];
    querySnapshot.forEach((doc) => {
      allTasks.push(doc.data());
    });
    updateUI();
  });
}

function updateUI() {
  const todayString = new Date().toISOString().split('T')[0];
  const totalTasks = allTasks.filter(task => task.dueDate >= todayString).length;
  const deadlines = allTasks.filter(task => task.dueDate === todayString).length;
  
  document.getElementById('task-count').textContent = totalTasks;
  document.getElementById('deadline-count').textContent = deadlines;

  if (document.querySelector('.tabs button:first-child').classList.contains('active')) {
    showTasks();
  } else {
    showPreviousTasks();
  }
}

window.showTasks = function() {
  document.querySelector('.tabs button:first-child').classList.add('active');
  document.querySelector('.tabs button:last-child').classList.remove('active');
  const tasksDisplay = document.getElementById('tasks-display');
  const todayString = new Date().toISOString().split('T')[0];
  const currentTasks = allTasks.filter(task => task.dueDate >= todayString); 
  tasksDisplay.innerHTML = '';

  if (currentTasks.length === 0) {
    tasksDisplay.innerHTML = '<p class="no-tasks">No tasks to do</p><p class="no-tasks">ENJOY the Day</p>';
  } else {
    const taskGrid = document.createElement('div');
    taskGrid.className = 'task-grid';
    currentTasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    currentTasks.forEach(task => {
      const taskCard = document.createElement('div');
      taskCard.className = 'task-card';
      
      const dueDate = new Date(task.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let cardColor = '';
      if (dueDate.toDateString() === today.toDateString()) {
        cardColor = 'due-today';
      } else {
        const diffTime = dueDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= 3) {
           cardColor = 'due-soon'; 
        }
      }
      taskCard.classList.add(cardColor);

      taskCard.innerHTML = `
        <h3>${task.subject}</h3>
        <p class="description">${task.description}</p>
        <p class="due-date">Due Date: ${task.dueDate}</p>
      `;
      taskGrid.appendChild(taskCard);
    });
    tasksDisplay.appendChild(taskGrid);
  }
};

window.showPreviousTasks = function() {
  document.querySelector('.tabs button:last-child').classList.add('active');
  document.querySelector('.tabs button:first-child').classList.remove('active');
  const tasksDisplay = document.getElementById('tasks-display');
  const todayString = new Date().toISOString().split('T')[0];
  const previousTasks = allTasks.filter(task => task.dueDate < todayString);
  tasksDisplay.innerHTML = '';

  if (previousTasks.length === 0) {
    tasksDisplay.innerHTML = '<p class="no-tasks">No previous tasks found.</p>';
  } else {
    const taskGrid = document.createElement('div');
    taskGrid.className = 'task-grid';
    previousTasks.forEach(task => {
      const taskCard = document.createElement('div');
      taskCard.className = 'task-card';
      taskCard.classList.add('overdue');
      taskCard.innerHTML = `
        <h3>${task.subject}</h3>
        <p class="description">${task.description}</p>
        <p class="due-date">Due Date: ${task.dueDate}</p>
      `;
      taskGrid.appendChild(taskCard);
    });
    tasksDisplay.appendChild(taskGrid);
  }
};

window.onload = () => {
  const tabs = document.querySelectorAll('.tabs button');
  if (tabs.length > 0) {
    tabs[0].classList.add('active');
  }
};