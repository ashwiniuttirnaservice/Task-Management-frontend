import Swal from "sweetalert2";

const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2800,
    timerProgressBar: true,
});

export function notify(message, icon = "success") {
    return Toast.fire({ icon, title: message });
}

export function confirmDelete({ title, text }) {
    return Swal.fire({
        title,
        text,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Delete",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#EF4444",
        cancelButtonColor: "#4F46E5",
        reverseButtons: true,
    }).then((result) => result.isConfirmed);
}
