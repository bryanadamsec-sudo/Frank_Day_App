import React, { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

// SUPABASE CONFIGURATION
const SUPABASE_URL = "https://qmoehbfbjqzmlcbnqrbh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_nOQwVuOubvZxbbiYRQTpgQ_jEQpMkfZ";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const JOB_STAGES = [
  "Collection",
  "Dismantling",
  "Material Available",
  "Cutting & Sewing",
  "Check Foam & Frame",
  "Upholstery & Assembly",
  "Quality Check",
  "Delivery",
];
const SERVICE_TYPES = [
  "Manufacturing",
  "Reupholstery",
  "Repair",
  "Replacement",
  "Warranty",
];
const UK_FABRIC_COMPANIES = [
  "Andrew Martin",
  "Clarke & Clarke",
  "GP & J Baker",
  "Ian Mankin",
  "J Brown Fabrics",
  "Jane Clayton",
  "Kirkby Design",
  "Linwood",
  "Moons",
  "Osborne & Little",
  "Romano",
  "Romo",
  "Sanderson",
  "Villa Nova",
  "Warwick Fabrics",
  "Zoffany",
  "Other",
];

const OPTIONAL_SERVICES = {
  DETAILS: [
    "Self Piping",
    "Contrast Piping",
    "Top Stitch",
    "Double Stitch",
    "Arm Caps",
    "Double Self Piping",
    "Double Contrast Piping",
    "Nails",
  ],
  STRUCTURAL: [
    "Spring Repair",
    "Spring Replacement",
    "Webbing Replacement",
    "Re-tension Webbing",
    "Frame Reinforcement",
    "Leg Replacement",
    "Castor Replacement",
  ],
  FOAM: [
    "Full Foam Replacement",
    "Partial Foam Replacement",
    "Seat Insert Replacement",
    "Back Insert Replacement",
  ],
  "FIRE RETARDANT": ["Barrier Cloth", "Calico"],
  SCOTCHGARD: ["Scotchgard Treatment"],
};

const NEEDS_REF = ["Contrast Piping", "Double Contrast Piping", "Nails"];

const PRODUCT_CATALOG = {
  Seat: [
    "Armchair",
    "Chair",
    "1 Seat Sofa",
    "2 Seat Sofa",
    "3 Seat Sofa",
    "4 Seat Sofa",
    "Stool",
  ],
  Cushion: [
    "Scatter Cushion",
    "Back Cushion",
    "Seat Cushion",
    "Inserts Back Cushion",
    "Inserts Seat Cushion",
    "Inserts Scatter Cushion",
  ],
  Curtain: ["Curtain", "Blind"],
  Boards: ["Headboard", "Bed", "Table", "Frame", "Bench Seat"],
  Cover: ["Loose Cover", "Cover"],
};

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const HOURLY_RATE = 18.4;

const DEFAULT_PERMISSIONS = {
  view_phone: false,
  view_address: false,
  create_job: false,
  delete_job: false,
  advance_job: true,
  use_timeclock: true,
  issue_invoice: true,
};

const getMondayDateString = (d) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  return monday.toISOString().split("T")[0];
};

const EMPTY_WEEK = {
  Monday: [],
  Tuesday: [],
  Wednesday: [],
  Thursday: [],
  Friday: [],
  Saturday: [],
  Sunday: [],
};

export default function App() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userRole, setUserRole] = useState("Level_2");

  const [isSignUp, setIsSignUp] = useState(false);
  const [signupName, setSignupName] = useState("");
  const [signupPhone, setSignupPhone] = useState("");

  const [activeTab, setActiveTab] = useState("jobs");

  // --- GLOBAL PERMISSIONS & ACCOUNTS STATE ---
  const [coWorkersList, setCoWorkersList] = useState(["Other"]);
  const [workerPermissions, setWorkerPermissions] = useState({});
  const [editingWorkerPerms, setEditingWorkerPerms] = useState("");
  const [tempPerms, setTempPerms] = useState({ ...DEFAULT_PERMISSIONS });
  const [allAccounts, setAllAccounts] = useState([]);

  // --- JOBS STATE ---
  const [jobs, setJobs] = useState([]);
  const [isAddingJob, setIsAddingJob] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [advancingJob, setAdvancingJob] = useState(null);
  const [expandedHistory, setExpandedHistory] = useState({});

  const [formData, setFormData] = useState({
    customer: "",
    phone: "",
    designer: "",
    deadlineType: "5",
    customDate: "",
    address: { postcode: "", houseNumber: "", streetName: "" },
    notes: "",
  });

  const [draftItem, setDraftItem] = useState({
    category: "Seat",
    name: "Armchair",
    qty: 1,
    serviceType: "Manufacturing",
    fabricCompany: "Warwick Fabrics",
    fabricCode: "",
    optionals: [],
    optionalRefs: {},
  });

  const [cartItems, setCartItems] = useState([]);
  const [stepSelectedStage, setStepSelectedStage] = useState(0);
  const [stepComment, setStepComment] = useState("");
  const [stepCoWorkers, setStepCoWorkers] = useState([]);

  // --- TIME SHEET & INVOICE STATE ---
  const [timeSheet, setTimeSheet] = useState(EMPTY_WEEK);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [currentStartTime, setCurrentStartTime] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [currentWeekStr, setCurrentWeekStr] = useState(
    getMondayDateString(new Date())
  );
  const [selectedWeekStr, setSelectedWeekStr] = useState(
    getMondayDateString(new Date())
  );
  const [availableWeeks, setAvailableWeeks] = useState([]);
  const [invoiceHours, setInvoiceHours] = useState(0);
  const [invoicesList, setInvoicesList] = useState([]);
  const [viewingInvoice, setViewingInvoice] = useState(null);
  const [contractorDetails, setContractorDetails] = useState({
    fullName: "",
    address: "",
    phone: "",
    sortCode: "",
    accountNumber: "",
    isSaved: false,
  });

  // --- AUTH CHECK & DATA FETCH ---
  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        const cleanEmail = session.user.email.trim().toLowerCase();
        const { data } = await supabase
          .from("user_roles")
          .select("*")
          .eq("email", cleanEmail);

        if (data && data.length > 0) {
          const profile = data[0];

          if (profile.status === "pending") {
            alert("Your account is pending approval by an administrator.");
            await supabase.auth.signOut();
            return;
          }
          if (profile.status === "frozen") {
            alert("Please contact Frank Day Upholstery.");
            await supabase.auth.signOut();
            return;
          }

          setUser(session.user);
          setUserProfile(profile);
          setUserRole(profile.role || "Level_2");

          fetchJobs();
          fetchPermissions();
          fetchActiveWorkers();

          if (profile.role === "Level_1" || profile.role === "Level 1") {
            fetchAllAccounts();
          }

          fetchUserTimesheets(cleanEmail);
          fetchInvoices(cleanEmail, profile.role || "Level_2");

          const localPunch = localStorage.getItem(`activePunch_${cleanEmail}`);
          if (localPunch) {
            setIsClockedIn(true);
            setCurrentStartTime(new Date(localPunch));
          }

          const savedContractor = localStorage.getItem(
            `contractorDetails_${cleanEmail}`
          );
          if (savedContractor)
            setContractorDetails(JSON.parse(savedContractor));
        } else {
          setUser(session.user);
          fetchActiveWorkers();
        }
      }
    };
    checkUser();
  }, []);

  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) alert(error.message);
    else window.location.reload();
  };

  const handleSignUp = async () => {
    if (!signupName || !signupPhone || !email || !password)
      return alert("Please fill all fields.");
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return alert(error.message);
    const { error: dbError } = await supabase.from("user_roles").insert([
      {
        email: email.trim().toLowerCase(),
        role: "Level_2",
        name: signupName,
        phone: signupPhone,
        status: "pending",
      },
    ]);
    if (dbError) alert(dbError.message);
    else {
      alert(
        "Account created successfully! It is pending administrator approval."
      );
      setIsSignUp(false);
    }
  };

  const fetchActiveWorkers = async () => {
    const { data } = await supabase
      .from("user_roles")
      .select("name")
      .neq("status", "frozen")
      .neq("status", "pending");
    if (data) {
      const names = data
        .map((d) => (d.name ? d.name.split(" ")[0] : ""))
        .filter(Boolean);
      const uniqueNames = [...new Set(names)].sort();
      setCoWorkersList([...uniqueNames, "Other"]);
      if (uniqueNames.length > 0) setEditingWorkerPerms(uniqueNames[0]);
    }
  };

  const fetchAllAccounts = async () => {
    const { data } = await supabase
      .from("user_roles")
      .select("*")
      .order("id", { ascending: true });
    if (data) setAllAccounts(data);
  };

  const approveAccount = async (account) => {
    const { error } = await supabase
      .from("user_roles")
      .update({ status: "active" })
      .eq("email", account.email);
    if (!error) {
      alert(
        `[SIMULATED EMAIL SENT]\n\nTo: ${
          account.email
        }\nSubject: Welcome to Frank Day Upholstery!\n\nHi ${
          account.name.split(" ")[0]
        },\n\nYour access is granted to the Frank Day Upholstery app. You can now log in using your email and password.\n\nBest regards,\nFrank Day Upholstery Team`
      );
      fetchAllAccounts();
      fetchActiveWorkers();
    }
  };

  const toggleFreezeAccount = async (account) => {
    const newStatus = account.status === "frozen" ? "active" : "frozen";
    const { error } = await supabase
      .from("user_roles")
      .update({ status: newStatus })
      .eq("email", account.email);
    if (!error) {
      fetchAllAccounts();
      fetchActiveWorkers();
    }
  };

  const fetchPermissions = async () => {
    const { data } = await supabase.from("worker_permissions").select("*");
    if (data) {
      const permMap = {};
      data.forEach((d) => {
        permMap[d.worker_name] = d.permissions;
      });
      setWorkerPermissions(permMap);
    }
  };

  useEffect(() => {
    if (workerPermissions[editingWorkerPerms])
      setTempPerms({
        ...DEFAULT_PERMISSIONS,
        ...workerPermissions[editingWorkerPerms],
      });
    else setTempPerms({ ...DEFAULT_PERMISSIONS });
  }, [editingWorkerPerms, workerPermissions]);

  const handleSavePermissions = async () => {
    const { data: existing } = await supabase
      .from("worker_permissions")
      .select("id")
      .eq("worker_name", editingWorkerPerms);
    if (existing && existing.length > 0)
      await supabase
        .from("worker_permissions")
        .update({ permissions: tempPerms })
        .eq("id", existing[0].id);
    else
      await supabase
        .from("worker_permissions")
        .insert([{ worker_name: editingWorkerPerms, permissions: tempPerms }]);
    alert(`Permissions saved for ${editingWorkerPerms}!`);
    fetchPermissions();
  };

  const hasPermission = (permKey) => {
    if (userRole === "Level_1" || userRole === "Level 1") return true;
    if (!userProfile || !userProfile.name) return DEFAULT_PERMISSIONS[permKey];
    const firstName = userProfile.name.split(" ")[0];
    const workerPerms = workerPermissions[firstName];
    if (!workerPerms) return DEFAULT_PERMISSIONS[permKey];
    return !!workerPerms[permKey];
  };

  // --- JOBS FUNCTIONS ---
  const fetchJobs = async () => {
    const { data } = await supabase
      .from("jobs")
      .select("*")
      .order("id", { ascending: false });
    if (data) setJobs(data);
  };
  const generateNewId = () => {
    const yearPrefix = "26";
    if (jobs.length === 0) return `#${yearPrefix}001`;
    const existingNumbers = jobs.map(
      (j) => parseInt(j.id.replace(`#${yearPrefix}`, "")) || 0
    );
    return `#${yearPrefix}${String(
      Math.max(...existingNumbers, 0) + 1
    ).padStart(3, "0")}`;
  };

  const handleDeleteJob = async (jobId) => {
    if (window.confirm(`Are you sure you want to delete job ${jobId}?`)) {
      await supabase.from("jobs").delete().eq("id", jobId);
      fetchJobs();
    }
  };

  const handlePrintJob = (job) => {
    const printWindow = window.open("", "_blank");

    const itemsHtml = (job.items || [])
      .map(
        (item) => `
      <div style="border: 1px solid #ccc; padding: 15px; margin-bottom: 10px; border-radius: 6px; background: #fdfdfd;">
        <div style="font-size: 16px; font-weight: bold; margin-bottom: 5px;">${
          item.qty
        }x ${item.name} (${item.serviceType})</div>
        <div style="font-size: 14px;"><strong>Fabric:</strong> ${
          item.fabricCompany
        } ${item.fabricCode ? `(${item.fabricCode})` : ""}</div>
        ${
          item.optionals && item.optionals.length > 0
            ? `<div style="font-size: 13px; margin-top: 5px; color: #444;"><strong>Extras:</strong> ${item.optionals.join(
                ", "
              )}</div>`
            : ""
        }
      </div>
    `
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>Work Order - ${job.id}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; color: #333; }
            .header { border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 20px; }
            .header h1 { margin: 0 0 5px 0; font-size: 24px; text-transform: uppercase; }
            .header h2 { margin: 0 0 10px 0; font-size: 18px; color: #555; }
            .details { margin-bottom: 20px; font-size: 14px; line-height: 1.6; }
            .notes { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin-top: 20px; border-radius: 4px; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Frank Day Upholstery</h1>
            <h2>Work Order: ${job.id}</h2>
          </div>
          <div class="details">
            <strong>Customer:</strong> ${job.customer}<br/>
            <strong>Designer / Contractor:</strong> ${
              job.designer || "N/A"
            }<br/>
            <strong>Phone:</strong> ${job.phone || "N/A"}<br/>
            <strong>Address:</strong> ${job.address || "N/A"}<br/>
            <strong>Deadline:</strong> <span style="color: red; font-weight: bold;">${
              job.deadline
            }</span>
          </div>
          <h3 style="border-bottom: 1px solid #ddd; padding-bottom: 5px;">Order Items:</h3>
          ${itemsHtml}
          
          ${
            job.notes
              ? `
          <div class="notes">
            <strong>Additional Notes:</strong><br/>
            <span style="font-size: 14px;">${job.notes}</span>
          </div>
          `
              : ""
          }
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const openEditJob = (job) => {
    setEditingJobId(job.id);
    const addressStr = job.address || "";
    let dType = "custom";
    let cDate = "";
    if (job.deadline) {
      const dParts = job.deadline.split("/");
      if (dParts.length === 3) cDate = `${dParts[2]}-${dParts[1]}-${dParts[0]}`;
    }

    setFormData({
      customer: job.customer || "",
      phone: job.phone || "",
      designer: job.designer || "",
      deadlineType: dType,
      customDate: cDate,
      address: { postcode: "", houseNumber: "", streetName: addressStr },
      notes: job.notes || "",
    });

    setCartItems(job.items || []);
    setIsAddingJob(true);
  };

  const handleRemoveStage = async (jobId, historyIndex, stageName) => {
    if (
      !window.confirm(
        `Are you sure you want to remove the stage: "${stageName}"?`
      )
    )
      return;
    const jobToUpdate = jobs.find((j) => j.id === jobId);
    const newHistory = jobToUpdate.history.filter((_, i) => i !== historyIndex);
    const stageIdx = JOB_STAGES.indexOf(stageName);
    const newCompleted = jobToUpdate.completed_stages.filter(
      (idx) => idx !== stageIdx
    );

    const { error } = await supabase
      .from("jobs")
      .update({ history: newHistory, completed_stages: newCompleted })
      .eq("id", jobId);
    if (error) alert(error.message);
    else fetchJobs();
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    const qtyToAdd = Number(draftItem.qty) > 0 ? Number(draftItem.qty) : 1;
    const combinedOptionals = draftItem.optionals.map((opt) => {
      if (NEEDS_REF.includes(opt) && draftItem.optionalRefs[opt])
        return `${opt} (Ref: ${draftItem.optionalRefs[opt]})`;
      return opt;
    });
    const newItem = {
      ...draftItem,
      qty: qtyToAdd,
      optionals: combinedOptionals,
      cartId: Date.now() + Math.random(),
    };
    setCartItems([...cartItems, newItem]);
    setDraftItem((prev) => ({
      ...prev,
      qty: 1,
      fabricCode: "",
      optionals: [],
      optionalRefs: {},
    }));
  };

  const removeCartItem = (cartId) =>
    setCartItems(cartItems.filter((i) => i.cartId !== cartId));
  const handleToggleOptional = (service) => {
    setDraftItem((prev) => {
      const isSelected = prev.optionals.includes(service);
      const newOptionals = isSelected
        ? prev.optionals.filter((s) => s !== service)
        : [...prev.optionals, service];
      const newRefs = { ...prev.optionalRefs };
      if (isSelected) delete newRefs[service];
      return { ...prev, optionals: newOptionals, optionalRefs: newRefs };
    });
  };
  const handleOptionalRefChange = (service, value) => {
    setDraftItem((prev) => ({
      ...prev,
      optionalRefs: { ...prev.optionalRefs, [service]: value },
    }));
  };

  const confirmAddJob = async () => {
    if (!formData.customer || cartItems.length === 0)
      return alert("Please fill customer details and add at least one item.");

    let deadlineStr = "";
    if (formData.deadlineType === "custom" && formData.customDate) {
      deadlineStr = new Date(formData.customDate).toLocaleDateString("en-GB");
    } else if (formData.deadlineType !== "custom") {
      deadlineStr = new Date(
        new Date().setDate(
          new Date().getDate() + parseInt(formData.deadlineType)
        )
      ).toLocaleDateString("en-GB");
    } else {
      deadlineStr = new Date().toLocaleDateString("en-GB");
    }

    const finalAddress = formData.address.houseNumber
      ? `${formData.address.houseNumber} ${
          formData.address.streetName
        }, ${formData.address.postcode.toUpperCase()}`
      : formData.address.streetName +
        (formData.address.postcode
          ? `, ${formData.address.postcode.toUpperCase()}`
          : "");

    const jobData = {
      customer: formData.customer,
      phone: formData.phone,
      designer: formData.designer,
      deadline: deadlineStr,
      address: finalAddress,
      items: cartItems,
      notes: formData.notes,
    };

    if (editingJobId) {
      const { error } = await supabase
        .from("jobs")
        .update(jobData)
        .eq("id", editingJobId);
      if (error) alert(error.message);
      else {
        fetchJobs();
        setIsAddingJob(false);
        setEditingJobId(null);
        setCartItems([]);
        setFormData({
          customer: "",
          phone: "",
          designer: "",
          deadlineType: "5",
          customDate: "",
          address: { postcode: "", houseNumber: "", streetName: "" },
          notes: "",
        });
      }
    } else {
      const newJob = {
        id: generateNewId(),
        ...jobData,
        completed_stages: [],
        history: [],
      };
      const { error } = await supabase.from("jobs").insert([newJob]);
      if (error) alert(error.message);
      else {
        fetchJobs();
        setIsAddingJob(false);
        setCartItems([]);
        setFormData({
          customer: "",
          phone: "",
          designer: "",
          deadlineType: "5",
          customDate: "",
          address: { postcode: "", houseNumber: "", streetName: "" },
          notes: "",
        });
      }
    }
  };

  const closeJobForm = () => {
    setIsAddingJob(false);
    setEditingJobId(null);
    setCartItems([]);
    setFormData({
      customer: "",
      phone: "",
      designer: "",
      deadlineType: "5",
      customDate: "",
      address: { postcode: "", houseNumber: "", streetName: "" },
      notes: "",
    });
  };

  const toggleCoWorker = (name) =>
    setStepCoWorkers(
      stepCoWorkers.includes(name)
        ? stepCoWorkers.filter((n) => n !== name)
        : [...stepCoWorkers, name]
    );

  const confirmAdvance = async () => {
    const jobToUpdate = jobs.find((j) => j.id === advancingJob.id);
    const leadName =
      userProfile && userProfile.name
        ? userProfile.name.split(" ")[0]
        : user.email.split("@")[0];
    const newLog = {
      stage: JOB_STAGES[stepSelectedStage],
      completedBy: leadName,
      coWorkers: stepCoWorkers,
      comment: stepComment,
      date: new Date().toLocaleDateString(),
    };
    const newCompleted = [
      ...(jobToUpdate.completed_stages || []),
      stepSelectedStage,
    ];
    const newHistory = [...(jobToUpdate.history || []), newLog];
    const { error } = await supabase
      .from("jobs")
      .update({ completed_stages: newCompleted, history: newHistory })
      .eq("id", advancingJob.id);
    if (error) alert(error.message);
    else {
      fetchJobs();
      setAdvancingJob(null);
      setStepComment("");
      setStepCoWorkers([]);
    }
  };

  // --- TIME SHEET FUNCTIONS ---
  const fetchUserTimesheets = async (userEmail) => {
    const { data } = await supabase
      .from("timesheets")
      .select("*")
      .eq("user_email", userEmail);
    if (data) {
      const weeks = [...new Set(data.map((d) => d.week_start))]
        .sort()
        .reverse();
      if (!weeks.includes(currentWeekStr)) weeks.unshift(currentWeekStr);
      setAvailableWeeks(weeks);
      const currentData = data.find((d) => d.week_start === selectedWeekStr);
      setTimeSheet(currentData ? currentData.data : EMPTY_WEEK);
    } else {
      setAvailableWeeks([currentWeekStr]);
    }
  };
  useEffect(() => {
    if (user) fetchUserTimesheets(user.email);
  }, [selectedWeekStr]);
  const saveWeeklySheetToDB = async (updatedData) => {
    const { data: existing } = await supabase
      .from("timesheets")
      .select("id")
      .eq("user_email", user.email)
      .eq("week_start", currentWeekStr);
    if (existing && existing.length > 0)
      await supabase
        .from("timesheets")
        .update({ data: updatedData })
        .eq("id", existing[0].id);
    else
      await supabase
        .from("timesheets")
        .insert([
          {
            user_email: user.email,
            week_start: currentWeekStr,
            data: updatedData,
          },
        ]);
  };
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      if (isClockedIn && currentStartTime && now.getHours() >= 22) {
        setIsClockedIn(false);
        localStorage.removeItem(`activePunch_${user.email}`);
        const dayIndex = now.getDay() === 0 ? 6 : now.getDay() - 1;
        const currentDayName = DAYS_OF_WEEK[dayIndex];
        const forcedOutTime = new Date(currentStartTime);
        forcedOutTime.setHours(16, 0, 0, 0);
        setTimeSheet((prev) => {
          const newData = { ...prev };
          if (!newData[currentDayName]) newData[currentDayName] = [];
          newData[currentDayName].push({
            in: currentStartTime.toISOString(),
            out: forcedOutTime.toISOString(),
          });
          saveWeeklySheetToDB(newData);
          return newData;
        });
        setCurrentStartTime(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isClockedIn, currentStartTime, user]);
  const playVoiceSound = (text) => {
    if ("speechSynthesis" in window) {
      const msg = new SpeechSynthesisUtterance(text);
      msg.lang = "en-US";
      window.speechSynthesis.speak(msg);
    }
  };
  const handlePunch = () => {
    const dayIndex = currentTime.getDay() === 0 ? 6 : currentTime.getDay() - 1;
    const currentDayName = DAYS_OF_WEEK[dayIndex];
    if (!isClockedIn) {
      if (window.confirm("Do you want to start your workday?")) {
        setIsClockedIn(true);
        setCurrentStartTime(currentTime);
        localStorage.setItem(
          `activePunch_${user.email}`,
          currentTime.toISOString()
        );
        playVoiceSound("Thanks");
      }
    } else {
      if (window.confirm("Do you want to end your workday?")) {
        setIsClockedIn(false);
        localStorage.removeItem(`activePunch_${user.email}`);
        playVoiceSound("Bye bye");
        setTimeSheet((prev) => {
          const newData = { ...prev };
          if (!newData[currentDayName]) newData[currentDayName] = [];
          newData[currentDayName].push({
            in: currentStartTime.toISOString(),
            out: currentTime.toISOString(),
          });
          saveWeeklySheetToDB(newData);
          return newData;
        });
        setCurrentStartTime(null);
      }
    }
  };
  const calculateDailyHours = (day) => {
    const records = timeSheet[day] || [];
    const dayIndex = currentTime.getDay() === 0 ? 6 : currentTime.getDay() - 1;
    const currentDayName = DAYS_OF_WEEK[dayIndex];
    const isActiveToday =
      isClockedIn &&
      currentDayName === day &&
      selectedWeekStr === currentWeekStr;
    let totalMs = 0;
    let minIn = null;
    let maxOut = null;
    records.forEach((r) => {
      const inDate = new Date(r.in);
      const outDate = new Date(r.out);
      totalMs += outDate - inDate;
      if (!minIn || inDate < minIn) minIn = inDate;
      if (!maxOut || outDate > maxOut) maxOut = outDate;
    });
    if (isActiveToday && currentStartTime) {
      totalMs += currentTime - currentStartTime;
      if (!minIn || currentStartTime < minIn) minIn = currentStartTime;
      if (!maxOut || currentTime > maxOut) maxOut = currentTime;
    }
    let totalHours = totalMs / (1000 * 60 * 60);
    if (minIn && maxOut) {
      const limit1315 = new Date(minIn);
      limit1315.setHours(13, 15, 0, 0);
      if (minIn < limit1315 && maxOut >= limit1315) totalHours -= 0.25;
    }
    return Math.max(0, totalHours);
  };
  const calculateWeeklyTotal = () => {
    return DAYS_OF_WEEK.reduce(
      (total, day) => total + calculateDailyHours(day),
      0
    );
  };

  // --- INVOICE FUNCTIONS ---
  const fetchInvoices = async (userEmail, role) => {
    let query = supabase
      .from("invoices")
      .select("*")
      .order("id", { ascending: false });
    if (role !== "Level_1" && role !== "Level 1")
      query = query.eq("user_email", userEmail);
    const { data } = await query;
    if (data) setInvoicesList(data);
  };
  const handleSendToInvoice = () => {
    const totalHours = calculateWeeklyTotal();
    if (totalHours <= 0)
      return alert("You have 0 logged hours this week to invoice.");
    setInvoiceHours(totalHours);
    setViewingInvoice(null);
    setActiveTab("invoice");
  };
  const handleSaveContractorDetails = () => {
    if (
      !contractorDetails.fullName ||
      !contractorDetails.accountNumber ||
      !contractorDetails.sortCode
    ) {
      return alert("Please fill in your full name and bank details.");
    }
    const finalDetails = { ...contractorDetails, isSaved: true };
    setContractorDetails(finalDetails);
    localStorage.setItem(
      `contractorDetails_${user.email}`,
      JSON.stringify(finalDetails)
    );
    alert("Details locked and saved successfully!");
  };
  const handleSubmitInvoice = async () => {
    const { data: allInvoices } = await supabase.from("invoices").select("id");
    const nextNum = (allInvoices?.length || 0) + 1;
    const invNumber = `INV-${String(nextNum).padStart(3, "0")}`;
    const totalAmount = invoiceHours * HOURLY_RATE;
    const newInvoiceRecord = {
      invoice_number: invNumber,
      user_email: user.email,
      week: selectedWeekStr,
      hours: invoiceHours,
      total: totalAmount,
      contractor_details: contractorDetails,
    };
    const { error } = await supabase
      .from("invoices")
      .insert([newInvoiceRecord]);
    if (error) alert("Error saving invoice: " + error.message);
    else {
      alert(
        `Invoice ${invNumber} submitted to Frank Day Upholstery Ltd for £${totalAmount.toFixed(
          2
        )}!`
      );
      fetchInvoices(user.email, userRole);
      const subject = `Invoice ${invNumber} - ${contractorDetails.fullName} - Week ${selectedWeekStr}`;
      const body = `Hello,\n\nPlease find my invoice details below for the week of ${selectedWeekStr}.\n\n-- INVOICE ${invNumber} --\nName: ${
        contractorDetails.fullName
      }\nBank Account: ${contractorDetails.accountNumber}\nSort Code: ${
        contractorDetails.sortCode
      }\n\nHours Worked: ${invoiceHours.toFixed(
        2
      )}\nRate: £${HOURLY_RATE.toFixed(
        2
      )}/hr\nTotal Amount Due: £${totalAmount.toFixed(2)}\n\nThank you,\n${
        contractorDetails.fullName
      }`;
      window.location.href = `mailto:emaillllllll@frankdayupholstery.co.uk?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`;
      setInvoiceHours(0);
    }
  };

  // --- RENDER HELPERS ---
  const getDisplayName = () => {
    if (userRole === "Level_1" || userRole === "Level 1") {
      const adminFirstName = userProfile?.name
        ? userProfile.name.split(" ")[0].toUpperCase()
        : "ADMIN";
      return `${adminFirstName} - ADMIN`;
    }
    return userProfile?.name
      ? userProfile.name.split(" ")[0].toUpperCase()
      : user.email.substring(0, 5).toUpperCase();
  };

  // --- LOGIN / SIGNUP SCREEN ---
  if (!user) {
    return (
      <div
        style={{
          padding: "50px",
          textAlign: "center",
          fontFamily: "sans-serif",
          backgroundColor: "#f9f9f9",
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <img
          src="/logo.png"
          alt="Login Logo"
          style={{ width: "100%", maxWidth: "300px", marginBottom: "40px" }}
        />
        <div style={{ maxWidth: "350px", width: "100%" }}>
          {!isSignUp ? (
            <>
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "15px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                placeholder="Email"
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "20px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                type="password"
                placeholder="Password"
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                style={{
                  width: "100%",
                  padding: "15px",
                  background: "#000",
                  color: "#fff",
                  border: "none",
                  fontWeight: "bold",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
                onClick={handleLogin}
              >
                SIGN IN
              </button>
              <button
                style={{
                  background: "none",
                  border: "none",
                  color: "#666",
                  textDecoration: "underline",
                  marginTop: "15px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
                onClick={() => setIsSignUp(true)}
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              <h3 style={{ margin: "0 0 20px 0" }}>Create Account</h3>
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "15px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                placeholder="Full Name"
                onChange={(e) => setSignupName(e.target.value)}
              />
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "15px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                placeholder="Phone Number"
                onChange={(e) => setSignupPhone(e.target.value)}
              />
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "15px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                placeholder="Email"
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                style={{
                  display: "block",
                  width: "100%",
                  marginBottom: "20px",
                  padding: "15px",
                  border: "1px solid #ddd",
                  borderRadius: "4px",
                }}
                type="password"
                placeholder="Create Password"
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                style={{
                  width: "100%",
                  padding: "15px",
                  background: "#000",
                  color: "#fff",
                  border: "none",
                  fontWeight: "bold",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
                onClick={handleSignUp}
              >
                REGISTER
              </button>
              <button
                style={{
                  background: "none",
                  border: "none",
                  color: "#666",
                  textDecoration: "underline",
                  marginTop: "15px",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
                onClick={() => setIsSignUp(false)}
              >
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // --- MAIN APP RENDER ---
  return (
    <div
      style={{
        fontFamily: "sans-serif",
        backgroundColor: "#f4f4f4",
        minHeight: "100vh",
      }}
    >
      <header
        style={{
          background: "#fff",
          padding: "10px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #eee",
        }}
      >
        <img
          src="/logo_header.png"
          alt="Header Logo"
          style={{ height: "45px", width: "auto" }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <div style={{ textAlign: "right" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "bold",
                background: "#f0f0f0",
                padding: "4px 12px",
                borderRadius: "12px",
                textTransform: "uppercase",
              }}
            >
              {getDisplayName()}
            </span>
          </div>
          <button
            onClick={() =>
              supabase.auth.signOut().then(() => window.location.reload())
            }
            style={{
              background: "#ff4d4f",
              color: "#fff",
              border: "none",
              padding: "8px 15px",
              fontSize: "11px",
              cursor: "pointer",
              borderRadius: "4px",
              fontWeight: "bold",
            }}
          >
            EXIT
          </button>
        </div>
      </header>

      {/* NAVIGATION TABS WITH PERMISSION CHECKS */}
      <div
        style={{
          background: "#fff",
          borderBottom: "2px solid #000",
          display: "flex",
          padding: "0 20px",
          overflowX: "auto",
        }}
      >
        <button
          onClick={() => setActiveTab("jobs")}
          style={activeTab === "jobs" ? styles.activeTab : styles.inactiveTab}
        >
          JOBS
        </button>
        {hasPermission("use_timeclock") && (
          <button
            onClick={() => setActiveTab("time")}
            style={activeTab === "time" ? styles.activeTab : styles.inactiveTab}
          >
            TIME
          </button>
        )}
        {hasPermission("issue_invoice") && (
          <button
            onClick={() => setActiveTab("invoice")}
            style={
              activeTab === "invoice" ? styles.activeTab : styles.inactiveTab
            }
          >
            INVOICE
          </button>
        )}
        {(userRole === "Level_1" || userRole === "Level 1") && (
          <button
            onClick={() => setActiveTab("permissions")}
            style={
              activeTab === "permissions"
                ? styles.activeTab
                : styles.inactiveTab
            }
          >
            PERMISSIONS
          </button>
        )}
      </div>

      <main style={{ padding: "20px", maxWidth: "800px", margin: "0 auto" }}>
        {/* --- JOBS SECTION --- */}
        {activeTab === "jobs" && (
          <>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h2>Active Jobs</h2>
              {hasPermission("create_job") && (
                <button
                  onClick={() => {
                    setIsAddingJob(true);
                    setEditingJobId(null);
                  }}
                  style={{
                    background: "#000",
                    color: "#fff",
                    padding: "10px 15px",
                    border: "none",
                    borderRadius: "4px",
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  + NEW JOB
                </button>
              )}
            </div>

            {jobs.map((job) => {
              const completedCount = (job.completed_stages || []).length;
              const progressPercent = Math.round(
                (completedCount / JOB_STAGES.length) * 100
              );
              return (
                <div
                  key={job.id}
                  style={{
                    background: "#fff",
                    border: "1px solid #ddd",
                    padding: "20px",
                    marginBottom: "20px",
                    borderRadius: "8px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "1px solid #eee",
                      paddingBottom: "10px",
                      marginBottom: "15px",
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: "20px" }}>
                      {job.id} - {job.customer}
                    </h3>

                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "center",
                      }}
                    >
                      <button
                        onClick={() =>
                          setExpandedHistory({
                            ...expandedHistory,
                            [job.id]: !expandedHistory[job.id],
                          })
                        }
                        style={{
                          cursor: "pointer",
                          fontSize: "12px",
                          border: "1px solid #ddd",
                          padding: "6px 12px",
                          borderRadius: "4px",
                          fontWeight: "bold",
                          background: expandedHistory[job.id] ? "#eee" : "#fff",
                        }}
                      >
                        {expandedHistory[job.id]
                          ? "HIDE DETAILS"
                          : "VIEW DETAILS"}
                      </button>

                      {/* BOTÕES DE ÍCONES ALINHADOS À DIREITA COM O MESMO PADRÃO */}
                      <button
                        onClick={() => handlePrintJob(job)}
                        style={{
                          cursor: "pointer",
                          background: "none",
                          border: "1px solid #666",
                          color: "#666",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "16px",
                        }}
                        title="Print Work Order"
                      >
                        🖨️
                      </button>

                      {(userRole === "Level_1" || userRole === "Level 1") && (
                        <>
                          <button
                            onClick={() => openEditJob(job)}
                            style={{
                              cursor: "pointer",
                              background: "none",
                              border: "1px solid #1976d2",
                              color: "#1976d2",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              fontSize: "16px",
                            }}
                            title="Edit Job"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteJob(job.id)}
                            style={{
                              cursor: "pointer",
                              background: "none",
                              border: "1px solid #ff4d4f",
                              color: "#ff4d4f",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              fontSize: "16px",
                            }}
                            title="Delete Job"
                          >
                            🗑
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: "14px",
                      marginBottom: "15px",
                      color: "#444",
                    }}
                  >
                    <div>
                      <strong>Deadline:</strong>{" "}
                      <span style={{ color: "red", fontWeight: "bold" }}>
                        {job.deadline}
                      </span>
                    </div>
                    {(hasPermission("view_phone") ||
                      hasPermission("view_address")) && (
                      <div
                        style={{
                          marginTop: "8px",
                          padding: "8px",
                          background: "#f0f8ff",
                          borderRadius: "4px",
                          border: "1px solid #cce5ff",
                          fontSize: "13px",
                        }}
                      >
                        {hasPermission("view_phone") && (
                          <span>
                            <strong>Phone:</strong> {job.phone || "N/A"}{" "}
                            &nbsp;|&nbsp;{" "}
                          </span>
                        )}
                        {hasPermission("view_address") && (
                          <span>
                            <strong>Address:</strong> {job.address}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      background: "#fdfdfd",
                      padding: "15px",
                      borderRadius: "6px",
                      border: "1px solid #f0f0f0",
                      marginBottom: "15px",
                    }}
                  >
                    <strong
                      style={{
                        fontSize: "12px",
                        color: "#888",
                        textTransform: "uppercase",
                        display: "block",
                        marginBottom: "10px",
                      }}
                    >
                      Order Items & Details:
                    </strong>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      {(job.items || []).map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            background: "#fff",
                            border: "1px solid #e0e0e0",
                            borderRadius: "6px",
                            padding: "12px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              borderBottom: "1px solid #eee",
                              paddingBottom: "8px",
                              marginBottom: "8px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "16px",
                                fontWeight: "bold",
                                color: "#000",
                              }}
                            >
                              {item.qty}x {item.name}
                            </span>
                            <span
                              style={{
                                fontSize: "13px",
                                fontWeight: "bold",
                                color: "#1976d2",
                                background: "#e3f2fd",
                                padding: "4px 10px",
                                borderRadius: "12px",
                              }}
                            >
                              {item.serviceType}
                            </span>
                          </div>

                          <div
                            style={{
                              fontSize: "15px",
                              color: "#333",
                              marginBottom:
                                item.optionals?.length > 0 ? "10px" : "0",
                            }}
                          >
                            <strong>Fabric:</strong> {item.fabricCompany}{" "}
                            {item.fabricCode ? (
                              <span
                                style={{ color: "#d32f2f", fontWeight: "bold" }}
                              >
                                ({item.fabricCode})
                              </span>
                            ) : (
                              ""
                            )}
                          </div>

                          {item.optionals && item.optionals.length > 0 && (
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: "6px",
                              }}
                            >
                              {item.optionals.map((opt, i) => (
                                <span
                                  key={i}
                                  style={{
                                    background: "#f5f5f5",
                                    border: "1px solid #ddd",
                                    color: "#444",
                                    padding: "5px 10px",
                                    borderRadius: "4px",
                                    fontSize: "13px",
                                  }}
                                >
                                  {opt}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {expandedHistory[job.id] && (
                    <div
                      style={{
                        marginTop: "15px",
                        padding: "15px",
                        borderTop: "2px solid #f0f0f0",
                        background: "#fafafa",
                        borderRadius: "0 0 8px 8px",
                      }}
                    >
                      {job.notes && (
                        <div style={{ marginBottom: "15px" }}>
                          <h4
                            style={{
                              fontSize: "12px",
                              margin: "0 0 5px 0",
                              color: "#888",
                            }}
                          >
                            ADDITIONAL NOTES
                          </h4>
                          <p
                            style={{
                              margin: 0,
                              padding: "10px",
                              background: "#fff3cd",
                              borderRadius: "4px",
                              color: "#856404",
                              fontSize: "14px",
                              lineHeight: "1.4",
                            }}
                          >
                            {job.notes}
                          </p>
                        </div>
                      )}
                      <h4
                        style={{
                          fontSize: "12px",
                          margin: "0 0 10px 0",
                          color: "#888",
                        }}
                      >
                        PROGRESS LOG
                      </h4>
                      {!job.history || job.history.length === 0 ? (
                        <p style={{ fontSize: "13px", color: "#999" }}>
                          No progress recorded yet.
                        </p>
                      ) : (
                        job.history.map((h, i) => (
                          <div
                            key={i}
                            style={{
                              background: "#fff",
                              padding: "12px",
                              borderRadius: "6px",
                              border: "1px solid #eee",
                              marginBottom: "10px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                marginBottom: "5px",
                              }}
                            >
                              <div>
                                <span
                                  style={{
                                    color: "#2e7d32",
                                    fontWeight: "bold",
                                  }}
                                >
                                  ✓ {h.stage}
                                </span>
                                {(userRole === "Level_1" ||
                                  userRole === "Level 1") && (
                                  <button
                                    onClick={() =>
                                      handleRemoveStage(job.id, i, h.stage)
                                    }
                                    style={{
                                      marginLeft: "10px",
                                      color: "#ff4d4f",
                                      border: "1px solid #ff4d4f",
                                      borderRadius: "4px",
                                      background: "none",
                                      cursor: "pointer",
                                      fontWeight: "bold",
                                      fontSize: "10px",
                                      padding: "2px 5px",
                                    }}
                                    title="Remove this stage"
                                  >
                                    ✖
                                  </button>
                                )}
                              </div>
                              <span style={{ fontSize: "11px", color: "#999" }}>
                                {h.date}
                              </span>
                            </div>
                            {h.comment && (
                              <p
                                style={{
                                  fontSize: "13px",
                                  color: "#333",
                                  fontStyle: "italic",
                                  margin: "5px 0",
                                }}
                              >
                                "{h.comment}"
                              </p>
                            )}
                            <div
                              style={{
                                fontSize: "12px",
                                color: "#666",
                                marginTop: "5px",
                                borderTop: "1px solid #f9f9f9",
                                paddingTop: "5px",
                              }}
                            >
                              Lead: {h.completedBy}{" "}
                              {h.coWorkers?.length > 0 &&
                                ` | Team: ${h.coWorkers.join(", ")}`}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  <div style={{ marginTop: "15px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "13px",
                        fontWeight: "bold",
                        marginBottom: "5px",
                      }}
                    >
                      <span>Progress: {completedCount}/8 Stages</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div
                      style={{
                        height: "12px",
                        background: "#eee",
                        borderRadius: "6px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${progressPercent}%`,
                          background: "#000",
                          transition: "width 0.3s",
                        }}
                      ></div>
                    </div>
                  </div>
                  {hasPermission("advance_job") && (
                    <button
                      onClick={() => setAdvancingJob(job)}
                      style={{
                        width: "100%",
                        padding: "14px",
                        marginTop: "20px",
                        background: "#fff",
                        border: "2px solid #000",
                        fontWeight: "bold",
                        cursor: "pointer",
                        borderRadius: "6px",
                        fontSize: "14px",
                      }}
                    >
                      ADVANCE STAGE ➔
                    </button>
                  )}
                </div>
              );
            })}

            {isAddingJob && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.8)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                }}
              >
                <div
                  style={{
                    background: "#fff",
                    padding: "25px",
                    borderRadius: "8px",
                    width: "95%",
                    maxWidth: "800px",
                    maxHeight: "90vh",
                    overflowY: "auto",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "2px solid #000",
                      paddingBottom: "10px",
                      marginBottom: "20px",
                    }}
                  >
                    <h3 style={{ margin: 0 }}>
                      {editingJobId ? "Edit Job" : "Create New Job"}
                    </h3>
                    {!editingJobId && (
                      <span style={{ fontSize: "14px", fontWeight: "bold" }}>
                        Job ID: {generateNewId()}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "15px",
                      marginBottom: "15px",
                      background: "#fffbeb",
                      padding: "10px",
                      borderRadius: "6px",
                      border: "1px solid #fde68a",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>DELIVERY DEADLINE</label>
                      <select
                        style={styles.input}
                        value={formData.deadlineType}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            deadlineType: e.target.value,
                          })
                        }
                      >
                        <option value="5">5 Days</option>
                        <option value="10">10 Days</option>
                        <option value="custom">Custom Date...</option>
                      </select>
                    </div>
                    {formData.deadlineType === "custom" && (
                      <div style={{ flex: 1 }}>
                        <label style={styles.label}>SELECT EXACT DATE</label>
                        <input
                          type="date"
                          style={styles.input}
                          value={formData.customDate}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customDate: e.target.value,
                            })
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "15px",
                      marginBottom: "15px",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>CUSTOMER NAME</label>
                      <input
                        style={styles.input}
                        value={formData.customer}
                        onChange={(e) =>
                          setFormData({ ...formData, customer: e.target.value })
                        }
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>DESIGNER OR CONTRACTOR</label>
                      <input
                        style={styles.input}
                        value={formData.designer}
                        onChange={(e) =>
                          setFormData({ ...formData, designer: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      marginBottom: "25px",
                    }}
                  >
                    <div style={{ flex: 1.5 }}>
                      <label style={styles.label}>PHONE</label>
                      <input
                        style={styles.input}
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                      />
                    </div>
                    {editingJobId ? (
                      <div style={{ flex: 3.5 }}>
                        <label style={styles.label}>FULL ADDRESS</label>
                        <input
                          style={styles.input}
                          value={formData.address.streetName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              address: {
                                postcode: "",
                                houseNumber: "",
                                streetName: e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    ) : (
                      <>
                        <div style={{ flex: 1.5 }}>
                          <label style={styles.label}>POSTCODE</label>
                          <input
                            style={styles.input}
                            value={formData.address.postcode}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                address: {
                                  ...formData.address,
                                  postcode: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <label style={styles.label}>NO.</label>
                          <input
                            style={styles.input}
                            value={formData.address.houseNumber}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                address: {
                                  ...formData.address,
                                  houseNumber: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div style={{ flex: 2 }}>
                          <label style={styles.label}>STREET NAME</label>
                          <input
                            style={styles.input}
                            value={formData.address.streetName}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                address: {
                                  ...formData.address,
                                  streetName: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      background: "#f0f4f8",
                      border: "1px solid #cce5ff",
                      padding: "20px",
                      borderRadius: "8px",
                      marginBottom: "20px",
                    }}
                  >
                    <h4 style={{ margin: "0 0 15px 0", color: "#004085" }}>
                      ITEM CONFIGURATION
                    </h4>
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        marginBottom: "15px",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <label style={styles.label}>CATEGORY</label>
                        <select
                          style={styles.input}
                          value={draftItem.category}
                          onChange={(e) => {
                            setDraftItem({
                              ...draftItem,
                              category: e.target.value,
                              name: PRODUCT_CATALOG[e.target.value][0],
                            });
                          }}
                        >
                          {Object.keys(PRODUCT_CATALOG).map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ flex: 2 }}>
                        <label style={styles.label}>ITEM NAME</label>
                        <select
                          style={styles.input}
                          value={draftItem.name}
                          onChange={(e) =>
                            setDraftItem({ ...draftItem, name: e.target.value })
                          }
                        >
                          {PRODUCT_CATALOG[draftItem.category].map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ width: "80px" }}>
                        <label style={styles.label}>QTY</label>
                        <input
                          type="number"
                          min="1"
                          value={draftItem.qty}
                          onChange={(e) =>
                            setDraftItem({ ...draftItem, qty: e.target.value })
                          }
                          style={{ ...styles.input, textAlign: "center" }}
                        />
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "15px",
                        marginBottom: "15px",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <label style={styles.label}>WORK TYPE</label>
                        <select
                          style={styles.input}
                          value={draftItem.serviceType}
                          onChange={(e) =>
                            setDraftItem({
                              ...draftItem,
                              serviceType: e.target.value,
                            })
                          }
                        >
                          {SERVICE_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={styles.label}>FABRIC BRAND</label>
                        <select
                          style={styles.input}
                          value={draftItem.fabricCompany}
                          onChange={(e) =>
                            setDraftItem({
                              ...draftItem,
                              fabricCompany: e.target.value,
                            })
                          }
                        >
                          {UK_FABRIC_COMPANIES.map((co) => (
                            <option key={co} value={co}>
                              {co}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ width: "120px" }}>
                        <label style={styles.label}>FABRIC CODE</label>
                        <input
                          style={styles.input}
                          value={draftItem.fabricCode}
                          onChange={(e) =>
                            setDraftItem({
                              ...draftItem,
                              fabricCode: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div style={{ marginBottom: "20px" }}>
                      <label style={styles.label}>
                        ADDITIONAL & OPTIONAL SERVICES
                      </label>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(160px, 1fr))",
                          gap: "15px",
                          background: "#fff",
                          padding: "15px",
                          borderRadius: "4px",
                          border: "1px solid #ddd",
                          alignItems: "start",
                        }}
                      >
                        {Object.entries(OPTIONAL_SERVICES).map(
                          ([category, services]) => (
                            <div key={category}>
                              <strong
                                style={{
                                  fontSize: "11px",
                                  display: "block",
                                  marginBottom: "8px",
                                  color: "#444",
                                  textTransform: "uppercase",
                                }}
                              >
                                {category}
                              </strong>
                              {services.map((service) => {
                                const isChecked =
                                  draftItem.optionals.includes(service);
                                const needsRef = NEEDS_REF.includes(service);
                                return (
                                  <div
                                    key={service}
                                    style={{ marginBottom: "6px" }}
                                  >
                                    <label
                                      style={{
                                        fontSize: "12px",
                                        display: "flex",
                                        alignItems: "flex-start",
                                        cursor: "pointer",
                                        lineHeight: "1.3",
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        style={{
                                          marginRight: "6px",
                                          marginTop: "2px",
                                        }}
                                        checked={isChecked}
                                        onChange={() =>
                                          handleToggleOptional(service)
                                        }
                                      />
                                      {service}
                                    </label>
                                    {isChecked && needsRef && (
                                      <input
                                        type="text"
                                        placeholder="Reference..."
                                        value={
                                          draftItem.optionalRefs[service] || ""
                                        }
                                        onChange={(e) =>
                                          handleOptionalRefChange(
                                            service,
                                            e.target.value
                                          )
                                        }
                                        style={{
                                          marginTop: "4px",
                                          marginLeft: "20px",
                                          width: "calc(100% - 20px)",
                                          padding: "6px 8px",
                                          fontSize: "11px",
                                          border: "1px solid #ccc",
                                          borderRadius: "4px",
                                          boxSizing: "border-box",
                                        }}
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                    <button
                      onClick={handleAddToCart}
                      style={{
                        width: "100%",
                        background: "#004085",
                        color: "#fff",
                        border: "none",
                        padding: "12px",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: "bold",
                      }}
                    >
                      + ADD ITEM TO ORDER
                    </button>
                  </div>

                  {cartItems.length > 0 && (
                    <div
                      style={{
                        background: "#fff",
                        padding: "15px",
                        borderRadius: "8px",
                        border: "2px dashed #ccc",
                        marginBottom: "20px",
                      }}
                    >
                      <label style={styles.label}>
                        ITEMS ADDED TO THIS JOB ({cartItems.length})
                      </label>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                          marginTop: "10px",
                        }}
                      >
                        {cartItems.map((item) => (
                          <div
                            key={item.cartId}
                            style={{
                              background: "#f9f9f9",
                              padding: "12px",
                              borderRadius: "6px",
                              border: "1px solid #e0e0e0",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                borderBottom: "1px solid #ddd",
                                paddingBottom: "8px",
                                marginBottom: "8px",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "16px",
                                  fontWeight: "bold",
                                  color: "#000",
                                }}
                              >
                                {item.qty}x {item.name}
                              </span>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "10px",
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: "bold",
                                    color: "#1976d2",
                                    background: "#e3f2fd",
                                    padding: "4px 10px",
                                    borderRadius: "12px",
                                  }}
                                >
                                  {item.serviceType}
                                </span>
                                <button
                                  onClick={() => removeCartItem(item.cartId)}
                                  style={{
                                    border: "none",
                                    color: "#ff4d4f",
                                    background: "none",
                                    cursor: "pointer",
                                    fontWeight: "bold",
                                    fontSize: "16px",
                                  }}
                                  title="Remove Item"
                                >
                                  ✖
                                </button>
                              </div>
                            </div>
                            <div
                              style={{
                                fontSize: "15px",
                                color: "#333",
                                marginBottom:
                                  item.optionals?.length > 0 ? "10px" : "0",
                              }}
                            >
                              <strong>Fabric:</strong> {item.fabricCompany}{" "}
                              {item.fabricCode ? (
                                <span
                                  style={{
                                    color: "#d32f2f",
                                    fontWeight: "bold",
                                  }}
                                >
                                  ({item.fabricCode})
                                </span>
                              ) : (
                                ""
                              )}
                            </div>
                            {item.optionals.length > 0 && (
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: "6px",
                                }}
                              >
                                {item.optionals.map((opt, i) => (
                                  <span
                                    key={i}
                                    style={{
                                      background: "#fff",
                                      border: "1px solid #ccc",
                                      color: "#444",
                                      padding: "5px 10px",
                                      borderRadius: "4px",
                                      fontSize: "13px",
                                    }}
                                  >
                                    {opt}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: "20px" }}>
                    <label style={styles.label}>GLOBAL JOB NOTES</label>
                    <textarea
                      style={{
                        width: "100%",
                        padding: "10px",
                        border: "1px solid #ccc",
                        borderRadius: "4px",
                        boxSizing: "border-box",
                        height: "60px",
                        resize: "vertical",
                      }}
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({ ...formData, notes: e.target.value })
                      }
                    />
                  </div>
                  <button
                    style={{
                      width: "100%",
                      padding: "15px",
                      background: "#000",
                      color: "#fff",
                      border: "none",
                      fontWeight: "bold",
                      cursor: "pointer",
                      borderRadius: "4px",
                    }}
                    onClick={confirmAddJob}
                  >
                    {editingJobId ? "SAVE CHANGES" : "GENERATE ORDER"}
                  </button>
                  <button
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "5px",
                      background: "#fff",
                      border: "1px solid #000",
                      cursor: "pointer",
                      borderRadius: "4px",
                    }}
                    onClick={closeJobForm}
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}

            {advancingJob && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                }}
              >
                <div
                  style={{
                    background: "#fff",
                    padding: "25px",
                    borderRadius: "8px",
                    width: "90%",
                    maxWidth: "400px",
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    Advance Stage: {advancingJob.id}
                  </h3>
                  <select
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginBottom: "15px",
                    }}
                    value={stepSelectedStage}
                    onChange={(e) =>
                      setStepSelectedStage(Number(e.target.value))
                    }
                  >
                    {JOB_STAGES.map((s, i) => (
                      <option
                        key={i}
                        value={i}
                        disabled={advancingJob.completed_stages?.includes(i)}
                      >
                        {s}{" "}
                        {advancingJob.completed_stages?.includes(i) ? "✓" : ""}
                      </option>
                    ))}
                  </select>
                  <textarea
                    style={{
                      width: "100%",
                      padding: "10px",
                      height: "60px",
                      marginBottom: "15px",
                      fontSize: "14px",
                    }}
                    placeholder="Technical notes..."
                    onChange={(e) => setStepComment(e.target.value)}
                  />
                  <div style={{ marginBottom: "15px" }}>
                    <p
                      style={{
                        fontSize: "12px",
                        fontWeight: "bold",
                        marginBottom: "10px",
                      }}
                    >
                      Team Assistance:
                    </p>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                    >
                      {coWorkersList.map((cw) => (
                        <label
                          key={cw}
                          style={{
                            fontSize: "12px",
                            background: stepCoWorkers.includes(cw)
                              ? "#000"
                              : "#eee",
                            color: stepCoWorkers.includes(cw) ? "#fff" : "#000",
                            padding: "6px 12px",
                            borderRadius: "20px",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            style={{ display: "none" }}
                            onChange={() => toggleCoWorker(cw)}
                          />
                          {cw}
                        </label>
                      ))}
                    </div>
                  </div>
                  <button
                    style={{
                      width: "100%",
                      padding: "14px",
                      background: "#000",
                      color: "#fff",
                      border: "none",
                      fontWeight: "bold",
                      cursor: "pointer",
                      borderRadius: "6px",
                    }}
                    onClick={confirmAdvance}
                  >
                    SAVE LOG
                  </button>
                  <button
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "8px",
                      background: "#fff",
                      border: "1px solid #000",
                      cursor: "pointer",
                      borderRadius: "6px",
                    }}
                    onClick={() => setAdvancingJob(null)}
                  >
                    CANCEL
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* --- TIME SECTION --- */}
        {activeTab === "time" && hasPermission("use_timeclock") && (
          <div
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              padding: "25px",
              borderRadius: "8px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                borderBottom: "2px solid #000",
                paddingBottom: "15px",
              }}
            >
              <h2 style={{ margin: 0 }}>Time Clock</h2>
              <select
                value={selectedWeekStr}
                onChange={(e) => setSelectedWeekStr(e.target.value)}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  fontWeight: "bold",
                }}
              >
                {availableWeeks.map((week) => (
                  <option key={week} value={week}>
                    Week of{" "}
                    {new Date(week).toLocaleDateString("en-GB", {
                      month: "short",
                      day: "numeric",
                    })}
                  </option>
                ))}
              </select>
            </div>
            {selectedWeekStr === currentWeekStr && (
              <button
                onClick={handlePunch}
                style={{
                  width: "100%",
                  maxWidth: "400px",
                  margin: "0 auto",
                  padding: "40px 20px",
                  borderRadius: "20px",
                  border: "none",
                  cursor: "pointer",
                  background: isClockedIn ? "#dc3545" : "#1976d2",
                  color: "#fff",
                  boxShadow: "0 6px 12px rgba(0,0,0,0.15)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  transition: "background 0.3s",
                }}
              >
                <span
                  style={{
                    fontSize: "28px",
                    fontWeight: "bold",
                    marginBottom: "15px",
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                  }}
                >
                  {isClockedIn ? "END WORKDAY" : "START WORKDAY"}
                </span>
                <span style={{ fontSize: "16px", marginBottom: "5px" }}>
                  {currentTime.toLocaleDateString("en-GB", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
                <span
                  style={{
                    fontSize: "40px",
                    fontWeight: "bold",
                    fontFamily: "monospace",
                  }}
                >
                  {currentTime.toLocaleTimeString("en-GB")}
                </span>
              </button>
            )}
            <div style={{ marginTop: "40px", textAlign: "left" }}>
              <h3
                style={{
                  borderBottom: "1px solid #ddd",
                  paddingBottom: "10px",
                  marginBottom: "15px",
                }}
              >
                {selectedWeekStr === currentWeekStr
                  ? "This Week's Logs"
                  : "Archived Logs"}
              </h3>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {DAYS_OF_WEEK.map((day) => {
                  const records = timeSheet[day] || [];
                  const dayIndex =
                    currentTime.getDay() === 0 ? 6 : currentTime.getDay() - 1;
                  const isActiveToday =
                    isClockedIn &&
                    DAYS_OF_WEEK[dayIndex] === day &&
                    selectedWeekStr === currentWeekStr;
                  const hoursWorked = calculateDailyHours(day);
                  return (
                    <div
                      key={day}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        background: "#f9f9f9",
                        padding: "12px 15px",
                        borderRadius: "6px",
                        border: "1px solid #eee",
                      }}
                    >
                      <div
                        style={{
                          width: "100px",
                          fontWeight: "bold",
                          fontSize: "14px",
                        }}
                      >
                        {day}
                      </div>
                      <div style={{ flex: 1, padding: "0 15px" }}>
                        {records.map((r, i) => (
                          <div
                            key={i}
                            style={{
                              fontSize: "12px",
                              color: "#666",
                              marginBottom: "4px",
                            }}
                          >
                            In:{" "}
                            {new Date(r.in).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            ➔ Out:{" "}
                            {new Date(r.out).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        ))}
                        {isActiveToday && currentStartTime && (
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#1976d2",
                              fontWeight: "bold",
                            }}
                          >
                            In:{" "}
                            {currentStartTime.toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            ➔ Active...
                          </div>
                        )}
                        {!records.length && !isActiveToday && (
                          <div style={{ fontSize: "12px", color: "#aaa" }}>
                            No entries
                          </div>
                        )}
                      </div>
                      <div
                        style={{
                          width: "60px",
                          textAlign: "right",
                          fontWeight: "bold",
                          color: hoursWorked > 0 ? "#2e7d32" : "#999",
                        }}
                      >
                        {hoursWorked.toFixed(2)} h
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                style={{
                  marginTop: "20px",
                  borderTop: "2px solid #000",
                  paddingTop: "15px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ fontSize: "20px", fontWeight: "bold" }}>
                  Total Week: {calculateWeeklyTotal().toFixed(2)} h
                </div>
                {selectedWeekStr === currentWeekStr &&
                  hasPermission("issue_invoice") && (
                    <button
                      onClick={handleSendToInvoice}
                      style={{
                        background: "#000",
                        color: "#fff",
                        border: "none",
                        padding: "12px 20px",
                        borderRadius: "4px",
                        fontWeight: "bold",
                        cursor: "pointer",
                      }}
                    >
                      SEND TO INVOICE ➔
                    </button>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* --- INVOICE SECTION --- */}
        {activeTab === "invoice" && hasPermission("issue_invoice") && (
          <div
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              padding: "30px",
              borderRadius: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                borderBottom: "2px solid #000",
                paddingBottom: "15px",
              }}
            >
              <h2 style={{ margin: 0 }}>Invoice Management</h2>
              <select
                value={viewingInvoice ? viewingInvoice.id : "NEW"}
                onChange={(e) => {
                  if (e.target.value === "NEW") setViewingInvoice(null);
                  else
                    setViewingInvoice(
                      invoicesList.find((i) => i.id === Number(e.target.value))
                    );
                }}
                style={{
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  fontWeight: "bold",
                }}
              >
                {invoiceHours > 0 && (
                  <option value="NEW">
                    ✨ Generate Draft for Week {selectedWeekStr}
                  </option>
                )}
                {!viewingInvoice && invoiceHours === 0 && (
                  <option value="NEW">-- Select Past Invoice --</option>
                )}
                {invoicesList.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoice_number} - {inv.week}{" "}
                    {(userRole === "Level_1" || userRole === "Level 1") &&
                      `(${inv.user_email})`}
                  </option>
                ))}
              </select>
            </div>
            {!contractorDetails.isSaved && !viewingInvoice ? (
              <div>
                <h3 style={{ marginTop: 0 }}>Contractor Profile Setup</h3>
                <p
                  style={{
                    color: "#666",
                    fontSize: "14px",
                    marginBottom: "20px",
                  }}
                >
                  Please fill in your details to enable automatic invoicing.{" "}
                  <strong>
                    These details will be locked permanently once saved.
                  </strong>
                </p>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "15px",
                    maxWidth: "500px",
                  }}
                >
                  <div>
                    <label style={styles.label}>FULL NAME / COMPANY NAME</label>
                    <input
                      style={styles.input}
                      value={contractorDetails.fullName}
                      onChange={(e) =>
                        setContractorDetails({
                          ...contractorDetails,
                          fullName: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label style={styles.label}>ADDRESS</label>
                    <input
                      style={styles.input}
                      placeholder="Your full address"
                      value={contractorDetails.address}
                      onChange={(e) =>
                        setContractorDetails({
                          ...contractorDetails,
                          address: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label style={styles.label}>PHONE NUMBER</label>
                    <input
                      style={styles.input}
                      value={contractorDetails.phone}
                      onChange={(e) =>
                        setContractorDetails({
                          ...contractorDetails,
                          phone: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <div style={{ flex: 1 }}>
                      <label style={styles.label}>SORT CODE</label>
                      <input
                        style={styles.input}
                        placeholder="00-00-00"
                        value={contractorDetails.sortCode}
                        onChange={(e) =>
                          setContractorDetails({
                            ...contractorDetails,
                            sortCode: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div style={{ flex: 2 }}>
                      <label style={styles.label}>ACCOUNT NUMBER</label>
                      <input
                        style={styles.input}
                        value={contractorDetails.accountNumber}
                        onChange={(e) =>
                          setContractorDetails({
                            ...contractorDetails,
                            accountNumber: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleSaveContractorDetails}
                    style={{
                      background: "#2e7d32",
                      color: "#fff",
                      padding: "15px",
                      border: "none",
                      borderRadius: "4px",
                      fontWeight: "bold",
                      cursor: "pointer",
                      marginTop: "10px",
                    }}
                  >
                    LOCK & SAVE DETAILS
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {(() => {
                  const currentInvDetails = viewingInvoice
                    ? viewingInvoice.contractor_details
                    : contractorDetails;
                  const currentInvHours = viewingInvoice
                    ? viewingInvoice.hours
                    : invoiceHours;
                  const currentInvTotal = viewingInvoice
                    ? viewingInvoice.total
                    : invoiceHours * HOURLY_RATE;
                  const currentInvNumber = viewingInvoice
                    ? viewingInvoice.invoice_number
                    : "DRAFT";
                  const currentInvWeek = viewingInvoice
                    ? viewingInvoice.week
                    : selectedWeekStr;
                  if (currentInvHours === 0 && !viewingInvoice)
                    return (
                      <p style={{ color: "#888", textAlign: "center" }}>
                        No invoice selected and no pending hours to generate.
                      </p>
                    );
                  return (
                    <>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          borderBottom: "2px solid #000",
                          paddingBottom: "20px",
                          marginBottom: "30px",
                        }}
                      >
                        <div>
                          <h1
                            style={{
                              margin: "0 0 5px 0",
                              fontSize: "32px",
                              color: "#333",
                              letterSpacing: "2px",
                            }}
                          >
                            INVOICE
                          </h1>
                          <div
                            style={{
                              fontSize: "14px",
                              color: "#666",
                              fontWeight: "bold",
                            }}
                          >
                            {currentInvNumber !== "DRAFT" &&
                              `NO: ${currentInvNumber}`}
                          </div>
                          <div style={{ fontSize: "14px", color: "#666" }}>
                            <strong>Period:</strong> Week of {currentInvWeek}
                          </div>
                        </div>
                        <div
                          style={{
                            textAlign: "right",
                            fontSize: "14px",
                            lineHeight: "1.5",
                          }}
                        >
                          <strong style={{ fontSize: "16px", color: "#000" }}>
                            {currentInvDetails.fullName}
                          </strong>
                          <br />
                          {currentInvDetails.address}
                          <br />
                          {currentInvDetails.phone}
                        </div>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "30px",
                          padding: "15px",
                          background: "#f9f9f9",
                          borderRadius: "6px",
                        }}
                      >
                        <div style={{ fontSize: "14px", lineHeight: "1.5" }}>
                          <strong
                            style={{
                              color: "#888",
                              fontSize: "11px",
                              display: "block",
                              marginBottom: "5px",
                            }}
                          >
                            BILL TO:
                          </strong>
                          <strong>Frank Day Upholstery Ltd</strong>
                          <br />
                          Kestrel House, George Street
                          <br />
                          High Wycombe, HP11 2RZ
                          <br />
                          01494 537338
                          <br />
                          emaillllllll@frankdayupholstery.co.uk
                        </div>
                      </div>
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          marginBottom: "30px",
                        }}
                      >
                        <thead>
                          <tr style={{ background: "#000", color: "#fff" }}>
                            <th style={{ padding: "12px", textAlign: "left" }}>
                              Description
                            </th>
                            <th
                              style={{ padding: "12px", textAlign: "center" }}
                            >
                              Hours
                            </th>
                            <th
                              style={{ padding: "12px", textAlign: "center" }}
                            >
                              Rate (£)
                            </th>
                            <th style={{ padding: "12px", textAlign: "right" }}>
                              Amount (£)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: "1px solid #eee" }}>
                            <td style={{ padding: "15px 12px" }}>
                              Upholstery service per hour
                            </td>
                            <td
                              style={{
                                padding: "15px 12px",
                                textAlign: "center",
                              }}
                            >
                              {Number(currentInvHours).toFixed(2)}
                            </td>
                            <td
                              style={{
                                padding: "15px 12px",
                                textAlign: "center",
                              }}
                            >
                              {HOURLY_RATE.toFixed(2)}
                            </td>
                            <td
                              style={{
                                padding: "15px 12px",
                                textAlign: "right",
                                fontWeight: "bold",
                              }}
                            >
                              {Number(currentInvTotal).toFixed(2)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-end",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#666",
                            background: "#f0f0f0",
                            padding: "15px",
                            borderRadius: "6px",
                          }}
                        >
                          <strong
                            style={{
                              display: "block",
                              marginBottom: "5px",
                              color: "#000",
                            }}
                          >
                            PAYMENT DETAILS
                          </strong>
                          <strong>Name:</strong> {currentInvDetails.fullName}
                          <br />
                          <strong>Sort Code:</strong>{" "}
                          {currentInvDetails.sortCode}
                          <br />
                          <strong>Account No:</strong>{" "}
                          {currentInvDetails.accountNumber}
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div
                            style={{
                              fontSize: "24px",
                              fontWeight: "bold",
                              borderTop: "2px solid #000",
                              paddingTop: "10px",
                            }}
                          >
                            TOTAL: £{Number(currentInvTotal).toFixed(2)}
                          </div>
                        </div>
                      </div>
                      {!viewingInvoice && (
                        <div style={{ marginTop: "40px", textAlign: "center" }}>
                          <button
                            onClick={handleSubmitInvoice}
                            style={{
                              background: "#000",
                              color: "#fff",
                              padding: "15px 30px",
                              border: "none",
                              borderRadius: "4px",
                              fontWeight: "bold",
                              cursor: "pointer",
                              fontSize: "16px",
                              boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
                            }}
                          >
                            SUBMIT & SEND INVOICE
                          </button>
                        </div>
                      )}
                      {viewingInvoice && (
                        <div
                          style={{
                            marginTop: "40px",
                            textAlign: "center",
                            padding: "15px",
                            background: "#e8f5e9",
                            color: "#2e7d32",
                            borderRadius: "6px",
                            fontWeight: "bold",
                          }}
                        >
                          ✓ This invoice has already been successfully
                          submitted.
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* --- PERMISSIONS SECTION (ADMIN ONLY) --- */}
        {activeTab === "permissions" &&
          (userRole === "Level_1" || userRole === "Level 1") && (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "20px" }}
            >
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #ddd",
                  padding: "30px",
                  borderRadius: "8px",
                }}
              >
                <h2
                  style={{
                    borderBottom: "2px solid #000",
                    paddingBottom: "10px",
                    marginTop: 0,
                  }}
                >
                  User Account Approvals & Status
                </h2>
                <h4
                  style={{
                    color: "#d97706",
                    marginTop: "20px",
                    marginBottom: "10px",
                  }}
                >
                  Pending Approvals
                </h4>
                {allAccounts.filter((acc) => acc.status === "pending")
                  .length === 0 ? (
                  <p style={{ fontSize: "13px", color: "#888" }}>
                    No pending accounts.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {allAccounts
                      .filter((acc) => acc.status === "pending")
                      .map((acc) => (
                        <div
                          key={acc.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            background: "#fffbeb",
                            padding: "10px 15px",
                            border: "1px solid #fde68a",
                            borderRadius: "6px",
                          }}
                        >
                          <div>
                            <strong
                              style={{ display: "block", fontSize: "14px" }}
                            >
                              {acc.name}
                            </strong>
                            <span style={{ fontSize: "12px", color: "#666" }}>
                              {acc.email} | {acc.phone}
                            </span>
                          </div>
                          <button
                            onClick={() => approveAccount(acc)}
                            style={{
                              background: "#059669",
                              color: "#fff",
                              border: "none",
                              padding: "8px 15px",
                              borderRadius: "4px",
                              fontWeight: "bold",
                              cursor: "pointer",
                              fontSize: "12px",
                            }}
                          >
                            APPROVE ACCOUNT
                          </button>
                        </div>
                      ))}
                  </div>
                )}
                <h4
                  style={{
                    color: "#004085",
                    marginTop: "30px",
                    marginBottom: "10px",
                  }}
                >
                  Manage Level 2 Accounts
                </h4>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  {allAccounts
                    .filter(
                      (acc) =>
                        acc.role !== "Level_1" && acc.status !== "pending"
                    )
                    .map((acc) => (
                      <div
                        key={acc.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          background:
                            acc.status === "frozen" ? "#fee2e2" : "#f0fdf4",
                          padding: "10px 15px",
                          border: "1px solid",
                          borderColor:
                            acc.status === "frozen" ? "#fca5a5" : "#bbf7d0",
                          borderRadius: "6px",
                        }}
                      >
                        <div>
                          <strong
                            style={{
                              display: "block",
                              fontSize: "14px",
                              color:
                                acc.status === "frozen" ? "#991b1b" : "#166534",
                            }}
                          >
                            {acc.name}{" "}
                            {acc.status === "frozen" ? "(FROZEN)" : ""}
                          </strong>
                          <span style={{ fontSize: "12px", color: "#666" }}>
                            {acc.email}
                          </span>
                        </div>
                        <button
                          onClick={() => toggleFreezeAccount(acc)}
                          style={{
                            background:
                              acc.status === "frozen" ? "#10b981" : "#ef4444",
                            color: "#fff",
                            border: "none",
                            padding: "8px 15px",
                            borderRadius: "4px",
                            fontWeight: "bold",
                            cursor: "pointer",
                            fontSize: "12px",
                          }}
                        >
                          {acc.status === "frozen"
                            ? "UNFREEZE ACCOUNT"
                            : "FREEZE ACCOUNT"}
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              <div
                style={{
                  background: "#fff",
                  border: "1px solid #ddd",
                  padding: "30px",
                  borderRadius: "8px",
                }}
              >
                <h2
                  style={{
                    borderBottom: "2px solid #000",
                    paddingBottom: "10px",
                    marginTop: 0,
                  }}
                >
                  System Permissions
                </h2>
                <p
                  style={{
                    color: "#666",
                    fontSize: "14px",
                    marginBottom: "20px",
                  }}
                >
                  Select a team member to configure what they can see and do
                  within the application.
                </p>
                <div style={{ marginBottom: "25px" }}>
                  <label style={styles.label}>SELECT CO-WORKER</label>
                  <select
                    style={{ ...styles.input, maxWidth: "300px" }}
                    value={editingWorkerPerms}
                    onChange={(e) => setEditingWorkerPerms(e.target.value)}
                  >
                    {coWorkersList
                      .filter((w) => w !== "Other")
                      .map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                  </select>
                </div>
                <div
                  style={{
                    background: "#f9f9f9",
                    padding: "20px",
                    borderRadius: "8px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "15px",
                  }}
                >
                  <div>
                    <strong
                      style={{
                        display: "block",
                        marginBottom: "10px",
                        fontSize: "13px",
                        color: "#444",
                      }}
                    >
                      CLIENT DATA
                    </strong>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ marginRight: "10px" }}
                        checked={tempPerms.view_phone}
                        onChange={(e) =>
                          setTempPerms({
                            ...tempPerms,
                            view_phone: e.target.checked,
                          })
                        }
                      />
                      View Customer Phone
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ marginRight: "10px" }}
                        checked={tempPerms.view_address}
                        onChange={(e) =>
                          setTempPerms({
                            ...tempPerms,
                            view_address: e.target.checked,
                          })
                        }
                      />
                      View Customer Address
                    </label>
                  </div>
                  <div>
                    <strong
                      style={{
                        display: "block",
                        marginBottom: "10px",
                        fontSize: "13px",
                        color: "#444",
                      }}
                    >
                      JOB MANAGEMENT
                    </strong>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ marginRight: "10px" }}
                        checked={tempPerms.create_job}
                        onChange={(e) =>
                          setTempPerms({
                            ...tempPerms,
                            create_job: e.target.checked,
                          })
                        }
                      />
                      Create New Jobs (+ NEW JOB)
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ marginRight: "10px" }}
                        checked={tempPerms.advance_job}
                        onChange={(e) =>
                          setTempPerms({
                            ...tempPerms,
                            advance_job: e.target.checked,
                          })
                        }
                      />
                      Advance Job Stages
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        style={{ marginRight: "10px" }}
                        checked={tempPerms.delete_job}
                        onChange={(e) =>
                          setTempPerms({
                            ...tempPerms,
                            delete_job: e.target.checked,
                          })
                        }
                      />
                      Delete Jobs (Trash Icon)
                    </label>
                  </div>
                  <div
                    style={{
                      gridColumn: "1 / -1",
                      borderTop: "1px solid #ddd",
                      paddingTop: "15px",
                      marginTop: "5px",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        marginBottom: "10px",
                        fontSize: "13px",
                        color: "#444",
                      }}
                    >
                      FEATURES ACCESS
                    </strong>
                    <div style={{ display: "flex", gap: "30px" }}>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          marginBottom: "8px",
                          fontSize: "14px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          style={{ marginRight: "10px" }}
                          checked={tempPerms.use_timeclock}
                          onChange={(e) =>
                            setTempPerms({
                              ...tempPerms,
                              use_timeclock: e.target.checked,
                            })
                          }
                        />
                        Access Time Clock Tab
                      </label>
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          marginBottom: "8px",
                          fontSize: "14px",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          style={{ marginRight: "10px" }}
                          checked={tempPerms.issue_invoice}
                          onChange={(e) =>
                            setTempPerms({
                              ...tempPerms,
                              issue_invoice: e.target.checked,
                            })
                          }
                        />
                        Issue Invoices Tab
                      </label>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleSavePermissions}
                  style={{
                    marginTop: "20px",
                    background: "#000",
                    color: "#fff",
                    padding: "12px 25px",
                    border: "none",
                    borderRadius: "4px",
                    fontWeight: "bold",
                    cursor: "pointer",
                  }}
                >
                  SAVE PERMISSIONS FOR {editingWorkerPerms.toUpperCase()}
                </button>
              </div>
            </div>
          )}
      </main>
    </div>
  );
}

const styles = {
  label: {
    display: "block",
    fontSize: "11px",
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: "5px",
    color: "#555",
  },
  input: {
    width: "100%",
    padding: "10px",
    border: "1px solid #ccc",
    borderRadius: "4px",
    boxSizing: "border-box",
    fontSize: "13px",
  },
  activeTab: {
    flex: 1,
    padding: "15px",
    background: "#000",
    color: "#fff",
    border: "none",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: "14px",
  },
  inactiveTab: {
    flex: 1,
    padding: "15px",
    background: "#fff",
    color: "#000",
    border: "none",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: "14px",
    borderBottom: "1px solid #eee",
  },
};
