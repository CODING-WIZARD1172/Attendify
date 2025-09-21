document.addEventListener("DOMContentLoaded", () => {
  // --- State Variables ---
  let currentUser = null;
  let attendanceSession = null; // { code: '...', timer: 300, students: [] }
  let countdownInterval = null;
  let teacherSyncInterval = null; // New variable for the teacher's sync

  // --- DOM Elements ---
  const sections = {
    roleSelection: document.getElementById("role-selection"),
    teacherLogin: document.getElementById("teacher-login"),
    teacherDashboard: document.getElementById("teacher-dashboard"),
    studentLogin: document.getElementById("student-login"),
    studentDashboard: document.getElementById("student-dashboard"),
  };
  const roleBtns = {
    teacher: document.getElementById("teacher-role-btn"),
    student: document.getElementById("student-role-btn"),
  };
  const loginForms = {
    teacher: document.getElementById("teacher-login-form"),
    student: document.getElementById("student-login-form"),
  };
  const backBtns = {
    teacher: document.getElementById("teacher-back-btn"),
    student: document.getElementById("student-back-btn"),
  };
  const logoutBtn = document.getElementById("logout-btn");

  // Teacher Dashboard Elements
  const startAttendanceBtn = document.getElementById("start-attendance-btn");
  const stopAttendanceBtn = document.getElementById("stop-attendance-btn");
  const timerInput = document.getElementById("timer-input");
  const countdownDisplay = document.getElementById("countdown-display");
  const attendanceStatusMessage = document.getElementById(
    "attendance-status-message"
  );
  const liveAttendanceTableBody = document.querySelector(
    "#live-attendance-table tbody"
  );

  // Student Dashboard Elements
  const attendanceBox = document.getElementById("attendance-box");
  const studentCountdown = document.getElementById("student-countdown");
  const faceScanBtn = document.getElementById("face-scan-btn");
  const faceStatus = document.getElementById("face-status");
  const locationVerifyBtn = document.getElementById("location-verify-btn");
  const locationStatus = document.getElementById("location-status");
  const attendanceCodeInput = document.getElementById("attendance-code-input");
  const submitCodeBtn = document.getElementById("submit-code-btn");
  const codeStatus = document.getElementById("code-status");
  const checkHistoryBtn = document.getElementById("check-history-btn");
  const historyCard = document.getElementById("history-card");
  const studentHistoryList = document.getElementById("student-history-list");

  // --- Utility Functions ---
  const showSection = (sectionId) => {
    Object.values(sections).forEach((section) => {
      section.classList.remove("active");
      section.classList.add("hidden");
    });
    sections[sectionId].classList.remove("hidden");
    sections[sectionId].classList.add("active");
  };

  const saveData = (key, data) =>
    localStorage.setItem(key, JSON.stringify(data));
  const loadData = (key) => JSON.parse(localStorage.getItem(key));

  const resetUI = () => {
    clearInterval(countdownInterval);
    clearInterval(teacherSyncInterval); // Clear the teacher sync interval
    attendanceSession = null;
    currentUser = null;
    logoutBtn.classList.add("hidden");
    liveAttendanceTableBody.innerHTML = "";
    attendanceStatusMessage.textContent = "";
    countdownDisplay.textContent = "";
    faceStatus.className = "status-icon";
    locationStatus.className = "status-icon";
    codeStatus.className = "status-icon";
    historyCard.classList.add("hidden");
    attendanceBox.classList.add("hidden");
    faceScanBtn.disabled = true;
    locationVerifyBtn.disabled = true;
    submitCodeBtn.disabled = true;
    startAttendanceBtn.classList.remove("hidden");
    stopAttendanceBtn.classList.add("hidden");
  };

  const updateCountdownDisplay = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    const display = `${minutes}:${
      remainingSeconds < 10 ? "0" : ""
    }${remainingSeconds}`;
    countdownDisplay.textContent = `Time Remaining: ${display}`;
    studentCountdown.textContent = `Time Remaining: ${display}`;
  };

  // --- New Function to Sync Teacher Dashboard ---
  const syncTeacherDashboard = () => {
    const storedSession = loadData("attendanceSession");
    if (
      storedSession &&
      storedSession.students.length > liveAttendanceTableBody.rows.length
    ) {
      // New student data found, so refresh the table
      liveAttendanceTableBody.innerHTML = "";
      storedSession.students.forEach((student) =>
        addStudentToLiveTable(student)
      );
    }
    // Also update the countdown display
    if (storedSession) {
      updateCountdownDisplay(storedSession.timer);
    }
  };

  // --- New Function to Sync Student Dashboard ---
  const syncStudentDashboard = () => {
    attendanceSession = loadData("attendanceSession");
    if (attendanceSession && attendanceSession.timer > 0) {
      attendanceBox.classList.remove("hidden");
      updateCountdownDisplay(attendanceSession.timer);
      faceScanBtn.disabled = false;
    } else {
      attendanceBox.classList.add("hidden");
      studentCountdown.textContent =
        "Please wait for the teacher to start the session.";
      faceScanBtn.disabled = true;
      locationVerifyBtn.disabled = true;
      submitCodeBtn.disabled = true;
    }
  };

  // --- Event Listeners ---
  roleBtns.teacher.addEventListener("click", () => showSection("teacherLogin"));
  roleBtns.student.addEventListener("click", () => showSection("studentLogin"));
  backBtns.teacher.addEventListener("click", () =>
    showSection("roleSelection")
  );
  backBtns.student.addEventListener("click", () =>
    showSection("roleSelection")
  );
  logoutBtn.addEventListener("click", () => {
    resetUI();
    showSection("roleSelection");
  });

  // Teacher Login & Dashboard
  loginForms.teacher.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("teacher-username").value;
    const password = document.getElementById("teacher-password").value;
    if (username === "teacher" && password === "pass123") {
      currentUser = "teacher";
      showSection("teacherDashboard");
      logoutBtn.classList.remove("hidden");

      // Initial sync on login
      attendanceSession = loadData("attendanceSession");
      if (attendanceSession && attendanceSession.timer > 0) {
        attendanceStatusMessage.textContent = `Session active. Code: ${attendanceSession.code}`;
        updateCountdownDisplay(attendanceSession.timer);
        liveAttendanceTableBody.innerHTML = "";
        attendanceSession.students.forEach((student) =>
          addStudentToLiveTable(student)
        );
        startAttendanceBtn.classList.add("hidden");
        stopAttendanceBtn.classList.remove("hidden");
      } else {
        startAttendanceBtn.classList.remove("hidden");
        stopAttendanceBtn.classList.add("hidden");
      }
      // Start the sync interval for the teacher's dashboard
      teacherSyncInterval = setInterval(syncTeacherDashboard, 3000);
    } else {
      alert("Invalid credentials!");
    }
  });

  startAttendanceBtn.addEventListener("click", () => {
    if (attendanceSession) {
      alert("An attendance session is already running!");
      return;
    }
    const timerMinutes = parseInt(timerInput.value, 10);
    if (timerMinutes > 0) {
      const newCode = Math.floor(1000 + Math.random() * 9000).toString();
      attendanceSession = {
        code: newCode,
        timer: timerMinutes * 60,
        students: [],
      };
      saveData("attendanceSession", attendanceSession);

      attendanceStatusMessage.textContent = `Session started! Code: ${newCode}`;
      countdownInterval = setInterval(() => {
        attendanceSession.timer--;
        updateCountdownDisplay(attendanceSession.timer);
        saveData("attendanceSession", attendanceSession);
        if (attendanceSession.timer <= 0) {
          clearInterval(countdownInterval);
          attendanceSession = null;
          saveData("attendanceSession", null);
          attendanceStatusMessage.textContent = "Session ended.";
          startAttendanceBtn.classList.remove("hidden");
          stopAttendanceBtn.classList.add("hidden");
        }
      }, 1000);

      startAttendanceBtn.classList.add("hidden");
      stopAttendanceBtn.classList.remove("hidden");
    } else {
      alert("Please set a valid timer.");
    }
  });

  stopAttendanceBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to stop the attendance session?")) {
      clearInterval(countdownInterval);
      attendanceSession = null;
      saveData("attendanceSession", null);
      attendanceStatusMessage.textContent = "Session manually stopped.";
      countdownDisplay.textContent = "";
      startAttendanceBtn.classList.remove("hidden");
      stopAttendanceBtn.classList.add("hidden");
    }
  });

  const addStudentToLiveTable = (student) => {
    const row = liveAttendanceTableBody.insertRow();
    row.innerHTML = `<td>${student.id}</td><td>${student.name}</td><td>${student.time}</td>`;
  };

  // Student Login & Dashboard
  loginForms.student.addEventListener("submit", (e) => {
    e.preventDefault();
    const studentId = document.getElementById("student-id").value;
    currentUser = {
      id: studentId,
      name: "Student " + studentId,
      history: loadData("studentHistory" + studentId) || [],
    };
    showSection("studentDashboard");
    logoutBtn.classList.remove("hidden");
    syncStudentDashboard();
  });

  setInterval(syncStudentDashboard, 2000);

  faceScanBtn.addEventListener("click", () => {
    faceStatus.className = "status-icon fas fa-spinner fa-spin";
    faceScanBtn.disabled = true;
    setTimeout(() => {
      const success = true;
      faceStatus.className = `status-icon fas ${
        success ? "fa-check success" : "fa-times fail"
      }`;
      if (success) locationVerifyBtn.disabled = false;
    }, 2000);
  });

  locationVerifyBtn.addEventListener("click", () => {
    locationStatus.className = "status-icon fas fa-spinner fa-spin";
    locationVerifyBtn.disabled = true;
    setTimeout(() => {
      const success = true;
      locationStatus.className = `status-icon fas ${
        success ? "fa-check success" : "fa-times fail"
      }`;
      if (success) submitCodeBtn.disabled = false;
    }, 2000);
  });

  submitCodeBtn.addEventListener("click", () => {
    if (!attendanceSession) {
      codeStatus.className = "status-icon fas fa-times fail";
      alert("Attendance session has expired or not started!");
      return;
    }

    const enteredCode = attendanceCodeInput.value;
    const faceScanned = faceStatus.classList.contains("fa-check");
    const locationVerified = locationStatus.classList.contains("fa-check");

    if (
      faceScanned &&
      locationVerified &&
      enteredCode === attendanceSession.code
    ) {
      codeStatus.className = "status-icon fas fa-check success";
      alert("Attendance Marked Successfully!");

      const newRecord = {
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        status: "Present",
      };

      currentUser.history.push(newRecord);
      saveData("studentHistory" + currentUser.id, currentUser.history);

      attendanceSession.students.push({
        id: currentUser.id,
        name: currentUser.name,
        time: new Date().toLocaleTimeString(),
      });
      saveData("attendanceSession", attendanceSession);

      attendanceBox.classList.add("hidden");
    } else {
      codeStatus.className = "status-icon fas fa-times fail";
      alert("Failed to mark attendance. Check face scan, location, and code.");
    }
  });

  checkHistoryBtn.addEventListener("click", () => {
    historyCard.classList.remove("hidden");
    studentHistoryList.innerHTML = "";
    const history = loadData("studentHistory" + currentUser.id) || [];
    history.forEach((record) => {
      const li = document.createElement("li");
      li.textContent = `Date: ${record.date}, Time: ${record.time}, Status: ${record.status}`;
      studentHistoryList.appendChild(li);
    });
  });
});
