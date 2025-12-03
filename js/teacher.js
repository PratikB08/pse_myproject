// js/teacher.js
import { auth, db, signOut, collection, addDoc, query, where, onSnapshot, onAuthStateChanged, getDocs, doc, deleteDoc, updateDoc } from './firebase.js';

// Set default class to 'Class 1' on page load
let selectedClass = 'Class 1';

onAuthStateChanged(auth, async (user) => {
  if (user) {
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("userId", "==", user.uid));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const userData = querySnapshot.docs[0].data();
      document.querySelector('.sidebar h2').textContent = userData.name;

      // CRITICAL: Automatically select the default class and load tasks immediately on login
      selectClass('Class 1');
    }
  } else {
    // Navigating to index.html
    window.location.href = 'index.html';
  }
});

window.logout = function() {
  signOut(auth).then(() => {
    // Navigating to index.html
    window.location.href = 'index.html';
  });
};

/**
 * Helper function to render a list of tasks into a single HTML string section.
 */
function renderTasksSection(tasks, title, emptyMessage, today) {
    const sectionHTML = tasks.length > 0
        ? tasks.map(task => {
            const dueDate = new Date(task.dueDate);
            let cardColor = '';
            // Note: checking for overdue tasks
            if (dueDate < today) {
              cardColor = 'overdue';
            } else if (dueDate.toDateString() === today.toDateString()) {
              cardColor = 'due-today';
            }
            // Escape backticks in description for template literal
            const escapedDescription = task.description ? task.description.replace(/`/g, '\\`') : '';

            return `
              <div class="task-card ${cardColor}">
                <h3>${task.subject}</h3>
                <p class="description">${task.description}</p>
                <p class="due-date">Due Date: ${task.dueDate}</p>
                <div class="task-actions">
                  <button onclick="startEdit('${task.id}', '${task.subject}', \`${escapedDescription}\`, '${task.dueDate}')">Edit</button>
                  <button onclick="deleteTask('${task.id}')" class="delete-btn">Delete</button>
                </div>
              </div>
            `;
          }).join('')
        : `<p class="no-tasks">${emptyMessage}</p>`;

    return `
        <div class="task-section">
            <h3>${title} (${tasks.length})</h3>
            <div class="task-grid">
                ${sectionHTML}
            </div>
        </div>
    `;
}

window.selectClass = function(className) {
  selectedClass = className;

  // 1. Update sidebar button styling
  document.querySelectorAll('.class-selector button').forEach(btn => btn.classList.remove('active'));
  const activeBtn = document.querySelector(`.class-selector button[onclick=\"selectClass('${className}')\"]`);
  if (activeBtn) {
    activeBtn.classList.add('active');
  }

  const tasksRef = collection(db, "tasks");
  const q = query(tasksRef, where("class", "==" , selectedClass));

  onSnapshot(q, (querySnapshot) => {
    const tasksContainer = document.getElementById('teacher-tasks');
    tasksContainer.innerHTML = '<h2>' + selectedClass + ' Tasks</h2>';

    const allTasks = [];
    querySnapshot.forEach((doc) => {
      // Get task ID for edit/delete functions
      allTasks.push({ id: doc.id, ...doc.data() });
    });

    // Set today for date comparison
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize time to midnight
    const todayString = new Date().toISOString().split('T')[0]; // YYYY-MM-DD for string comparison

    // 2. Separate tasks
    const currentTasks = allTasks
      .filter(task => task.dueDate >= todayString)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)); // Sort upcoming by date ascending

    const previousTasks = allTasks
      .filter(task => task.dueDate < todayString)
      .sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)); // Sort previous by date descending (most recent first)

    // 3. Render separated sections

    // Render Current/Upcoming Tasks
    tasksContainer.innerHTML += renderTasksSection(
      currentTasks,
      'Current/Upcoming Tasks',
      'No current or upcoming tasks.',
      today
    );

    // Render Previous Tasks
    tasksContainer.innerHTML += renderTasksSection(
      previousTasks,
      'Previous Tasks (Past Due)',
      'No previous tasks found.',
      today
    );
  });
};

window.addTask = async function() {
  const classSelect = document.getElementById('class-select');
  const subject = document.getElementById('subject').value;
  const description = document.getElementById('description').value;
  const dueDate = document.getElementById('due-date').value;
  const selectedClassForTask = classSelect.value;

  if (!selectedClassForTask) {
    alert("Please select a class first!");
    return;
  }
  if (!subject || !dueDate) {
    alert("Please fill in the Subject and Due Date.");
    return;
  }

  // START: Task Overload Prevention Logic
  const MAX_TASKS_PER_DAY = 4;
  const tasksRef = collection(db, "tasks");

  // Query for tasks for the selected class that have the exact same due date
  const overloadQuery = query(
    tasksRef,
    where("class", "==", selectedClassForTask),
    where("dueDate", "==", dueDate)
  );

  try {
    const querySnapshot = await getDocs(overloadQuery);
    const existingTasksCount = querySnapshot.size;

    if (existingTasksCount >= MAX_TASKS_PER_DAY) {
      // Alert the teacher and ask for confirmation to override
      if (!confirm(`TASK OVERLOAD ALERT: ${selectedClassForTask} already has ${existingTasksCount} tasks due on ${dueDate}. Adding another task may cause student burnout. Do you wish to proceed anyway?`)) {
        return; // Stop the function if the teacher clicks Cancel
      }
    }

    // Proceed to add the task
    await addDoc(collection(db, "tasks"), {
      subject,
      description,
      dueDate,
      class: selectedClassForTask,
      createdBy: auth.currentUser.uid,
    });
    alert("Task added successfully!");
    // Clear form inputs
    document.getElementById('subject').value = '';
    document.getElementById('description').value = '';
    document.getElementById('due-date').value = '';
    // Optional: Keep the class selected
    // classSelect.value = ''; // Uncomment to clear class selection too

  } catch (error) {
    alert("Error adding task: " + error.message);
  }
  // END: Task Overload Prevention Logic
};


window.deleteTask = async function(taskId) {
  if (confirm("Are you sure you want to delete this task?")) {
    try {
      await deleteDoc(doc(db, "tasks", taskId));
      console.log("Task deleted successfully!");
      // Since onSnapshot is active, the view will refresh automatically.
    } catch (error) {
      alert("Error deleting task: " + error.message);
    }
  }
};

window.startEdit = function(taskId, currentSubject, currentDesc, currentDueDate) {
  const desc = currentDesc.replace(/\\`/g, '`');
  document.getElementById('edit-task-id').value = taskId;
  document.getElementById('edit-subject').value = currentSubject;
  document.getElementById('edit-description').value = desc;
  document.getElementById('edit-due-date').value = currentDueDate;
  document.getElementById('edit-form-container').style.display = 'flex';
};

window.saveEdit = async function() {
  const taskId = document.getElementById('edit-task-id').value;
  const subject = document.getElementById('edit-subject').value;
  const description = document.getElementById('edit-description').value;
  const dueDate = document.getElementById('edit-due-date').value;

  if (subject && dueDate) {
    try {
      const taskRef = doc(db, "tasks", taskId);
      await updateDoc(taskRef, { subject, description, dueDate });
      document.getElementById('edit-form-container').style.display = 'none';
    } catch (error) {
      alert("Error updating task: " + error.message);
    }
  } else {
    alert("Subject and Due Date are required.");
  }
};

window.cancelEdit = function() {
  document.getElementById('edit-form-container').style.display = 'none';
};