import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { loginTeamUser } from "../store/authSlice";

const TeamLoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);
  const { register, handleSubmit } = useForm();

  const onSubmit = async (data) => {
    const resultAction = await dispatch(loginTeamUser(data));
    if (loginTeamUser.fulfilled.match(resultAction)) {
      navigate("/dashboard/team");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-3xl items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <div className="bg-slate-900 px-6 py-8 text-white sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">Polio Campaign Monitoring</p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">Field Worker Login</h1>
          <p className="mt-2 text-sm text-slate-300">Sign in to access your team dashboard.</p>
        </div>
        <div className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label htmlFor="team-username" className="block text-sm font-medium text-gray-700">CNIC (Username)</label>
            <input id="team-username" type="text" autoComplete="username" placeholder="Enter your CNIC" {...register("username")} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200" required />
          </div>
          <div>
            <label htmlFor="team-password" className="block text-sm font-medium text-gray-700">Password</label>
            <input id="team-password" type="password" autoComplete="current-password" placeholder="Enter your password" {...register("password")} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200" required />
          </div>
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50">
            {loading ? "Signing in..." : "Start Shift"}
          </button>
        </form>
        
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-teal-700 hover:text-teal-900">Back to UCMO / AIC login</Link>
        </div>
      </div>
      {/* Temporary testing credentials */}
      <aside className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-800">Testing shortcuts</h2>
        <p className="mt-2 break-words">M: 34567898765, 1122334455667</p>
        <p className="mt-1">F: 3740637899185</p>
        <p className="mt-1">T: 3740637899186</p>
      </aside>
      </div>
    </div>
  );
};

export default TeamLoginPage;
