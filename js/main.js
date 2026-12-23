const $ = (id) => document.getElementById(id);
const modal = new bootstrap.Modal($("addContactModal"));
const photoBox = document.querySelector(".contact-photo-preview");
const fields = ["fullName", "phoneNumber", "emailAddress", "address", "group", "notes"];
const colors = ["#6366f1", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

let contacts = JSON.parse(localStorage.getItem("contacts")) || [];
let editingId = null;
let photo = "";

const esc = (text = "") =>
  String(text).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const initials = (name) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

const color = (c) => colors[Number(c.id) % colors.length];

const avatar = (c) =>
  c.photo
    ? `<img src="${c.photo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
    : esc(initials(c.fullName));

function commit() 
{
  try {
    localStorage.setItem("contacts", JSON.stringify(contacts));
  } catch {
    Swal.fire({ icon: "error", title: "Storage space is full; try a smaller image." });
  }
  render();
}




function card(c) {
  const link = "d-inline-flex align-items-center justify-content-center text-decoration-none";
  const detail = (type, icon, value) =>
    value
      ? `<div class="contact-detail ${type}"><i class="fas ${icon}"></i><span>${esc(value)}</span></div>`
      : "";

  return `
  <div class="col-md-6">
    <div class="contact-card">
      <div class="contact-header">
        <div class="contact-avatar ${c.favorite ? "favorite" : ""} ${c.emergency ? "emergency" : ""}" style="background:${color(c)}">${avatar(c)}</div>
        <div class="contact-info"><h4>${esc(c.fullName)}</h4></div>
      </div>
      <div class="contact-details">
        ${detail("phone", "fa-phone", c.phoneNumber)}
        ${detail("email", "fa-envelope", c.emailAddress)}
        ${detail("address", "fa-map-marker-alt", c.address)}
      </div>
      <div class="contact-tags">
        ${c.group ? `<span class="tag ${esc(c.group)}">${esc(c.group[0].toUpperCase() + c.group.slice(1))}</span>` : ""}
        ${c.emergency ? '<span class="tag emergency"><i class="fas fa-heartbeat"></i> Emergency</span>' : ""}
      </div>
      <div class="contact-actions">
        <a class="contact-action call ${link}" title="Call" href="tel:${esc(c.phoneNumber)}"><i class="fas fa-phone"></i></a>
        ${c.emailAddress ? `<a class="contact-action email ${link}" title="Email" href="mailto:${esc(c.emailAddress)}"><i class="fas fa-envelope"></i></a>` : ""}
        <button class="contact-action favorite ${c.favorite ? "active" : ""}" title="Favorite" data-action="favorite" data-id="${c.id}"><i class="${c.favorite ? "fas" : "far"} fa-star"></i></button>
        <button class="contact-action emergency ${c.emergency ? "active" : ""}" title="Emergency" data-action="emergency" data-id="${c.id}"><i class="${c.emergency ? "fas" : "far"} fa-heart"></i></button>
        <button class="contact-action" title="Edit" data-action="edit" data-id="${c.id}"><i class="fas fa-edit"></i></button>
        <button class="contact-action delete" title="Delete" data-action="delete" data-id="${c.id}"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  </div>`;
}

const sideCard = (c) => `
  <div class="sidebar-contact-card">
    <div class="sidebar-contact-avatar" style="background:${color(c)}">${avatar(c)}</div>
    <div class="sidebar-contact-info">
      <h5>${esc(c.fullName)}</h5>
      <p>${esc(c.phoneNumber)}</p>
    </div>
    <a class="sidebar-call-btn favorites-call d-inline-flex align-items-center justify-content-center text-decoration-none" href="tel:${esc(c.phoneNumber)}" aria-label="Call"><i class="fas fa-phone"></i></a>
  </div>`;

function render() 
{
  const q = $("searchInput").value.trim().toLowerCase();
  const visible = contacts.filter((c) =>
    [c.fullName, c.phoneNumber, c.emailAddress].some((v) => v.toLowerCase().includes(q)));
  const favorites = contacts.filter((c) => c.favorite);
  const emergencies = contacts.filter((c) => c.emergency);

  $("rowData").innerHTML =
    visible.map(card).join("") ||
    '<div class="col-12"><p class="alert alert-danger text-center">No contacts found</p></div>';
  $("favoritesList").innerHTML =
    favorites.map(sideCard).join("") || '<p class="text-muted text-center">No favorites yet</p>';
  $("emergencyList").innerHTML =
    emergencies.map(sideCard).join("") || '<p class="text-muted text-center">No emergency contacts</p>';

  $("totalContacts").textContent = contacts.length;
  $("contactsCount").textContent = contacts.length;
  $("favoritesCount").textContent = favorites.length;
  $("emergencyCount").textContent = emergencies.length;
}


function showPhoto() 
{
  photoBox.innerHTML = photo
    ? `<img src="${photo}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`
    : '<i class="fas fa-user"></i>';
}

function setMode(contact) {
  $("contactForm").reset();
  editingId = contact ? contact.id : null;
  photo = contact ? contact.photo : "";
  if (contact) {
    fields.forEach((f) => ($(f).value = contact[f]));
    $("isFavorite").checked = contact.favorite;
    $("isEmergency").checked = contact.emergency;
  }
  showPhoto();
  $("addContactModalLabel").textContent = contact ? "Edit Contact" : "Add New Contact";
  $("saveContactBtn").classList.toggle("d-none", !!contact);
  $("updateContactBtn").classList.toggle("d-none", !contact);
}

function validate(data) {
  if (data.fullName.length < 2) return "Enter the name";
  if (!/^(\+20|0)1[0125]\d{8}$/.test(data.phoneNumber)) return "Enter the correct phone number.";
  if (data.emailAddress && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(data.emailAddress)) return "Enter the correct email";
  if (contacts.some((c) => c.phoneNumber === data.phoneNumber && c.id !== editingId)) return "This number is already registered.";
  return null;
}

function save() {
  const data = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  data.favorite = $("isFavorite").checked;
  data.emergency = $("isEmergency").checked;
  data.photo = photo;

  const error = validate(data);
  if (error) return Swal.fire({ icon: "error", title: error });

  const isEdit = editingId !== null;
  if (isEdit) {
    contacts = contacts.map((c) => (c.id === editingId ? { ...c, ...data } : c));
  } else {
    contacts.push({ ...data, id: Date.now().toString() });
  }

  modal.hide();
  Swal.fire({ icon: "success", title: isEdit ? "Contact updated" : "Contact added", timer: 1500, showConfirmButton: false });
  commit();
}



$("addContactBtn").addEventListener("click", () => setMode());
$("saveContactBtn").addEventListener("click", save);
$("updateContactBtn").addEventListener("click", save);
$("contactForm").addEventListener("submit", (e) => e.preventDefault());
$("searchInput").addEventListener("input", render);




$("photoInput").addEventListener("change", (e) => 
{
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const size = Math.min(img.width, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 200;
    canvas.getContext("2d").drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 200, 200);
    photo = canvas.toDataURL("image/jpeg", 0.8);
    URL.revokeObjectURL(img.src);
    showPhoto();
  };
  img.src = URL.createObjectURL(file);
});

document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  const contact = contacts.find((c) => c.id === id);

  if (action === "favorite" || action === "emergency") {
    contact[action] = !contact[action];
    commit();
  } else if (action === "edit") {
    setMode(contact);
    modal.show();
  } else if (action === "delete") {
    const result = await Swal.fire({
      icon: "warning",
      title: "Are you sure?",
      text: `Delete ${contact.fullName}?`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc3545",
    });
    if (!result.isConfirmed) return;
    contacts = contacts.filter((c) => c.id !== id);
    commit();
    Swal.fire({ icon: "success", title: "Contact deleted", timer: 1500, showConfirmButton: false });
  }
});

render();