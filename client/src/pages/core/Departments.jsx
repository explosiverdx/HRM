import { Edit2, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import DataTable from "../../components/DataTable";
import Modal from "../../components/Modal";
import StatusBadge from "../../components/StatusBadge";
import api from "../../services/api";

const emptyForm = { name: "", description: "", status: "active" };

const Departments = () => {
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = () => api.get("/departments").then(({ data }) => setDepartments(data.data));
  useEffect(() => { load(); }, []);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    try {
      if (editing) await api.put(`/departments/${editing._id}`, form);
      else await api.post("/departments", form);
      setEditing(null);
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const columns = [
    { key: "name", label: "Name" },
    { key: "description", label: "Description" },
    { key: "status", label: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "actions", label: "Actions", render: (row) => (
      <div className="flex gap-2">
        <button className="btn-soft h-9 w-9 p-0" onClick={() => { setEditing(row); setForm({ name: row.name, description: row.description || "", status: row.status }); }}><Edit2 size={16} /></button>
        <button className="btn-danger h-9 w-9 p-0" onClick={async () => { await api.delete(`/departments/${row._id}`); load(); }}><Trash2 size={16} /></button>
      </div>
    ) }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-2xl font-bold text-ink">Department Management</h2><p className="text-sm text-slate-500">Create and maintain departments.</p></div>
        <button className="btn-primary" onClick={() => { setEditing({}); setForm(emptyForm); }}><Plus size={18} /> Add Department</button>
      </div>
      <DataTable columns={columns} rows={departments} />
      {editing && (
        <Modal title={editing._id ? "Edit Department" : "Add Department"} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <input className="input" placeholder="Department name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <textarea className="input min-h-28" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select>
            <button className="btn-primary">Save Department</button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Departments;
