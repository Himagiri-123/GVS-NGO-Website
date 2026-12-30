import Swal from 'sweetalert2';
const color = '#1b5e20';
export const toastSuccess = (title) => Swal.fire({ toast: true, position: 'top-end', icon: 'success', title, timer: 2500, showConfirmButton: false });
export const showError = (text) => Swal.fire({ icon: 'error', title: 'Something went wrong', text, confirmButtonColor: color });
export const confirmDelete = async (text = 'This cannot be undone.') =>
  (await Swal.fire({ icon: 'warning', title: 'Are you sure?', text, showCancelButton: true, confirmButtonText: 'Yes, delete', confirmButtonColor: color })).isConfirmed;
