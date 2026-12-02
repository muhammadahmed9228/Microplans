import { useDispatch, useSelector } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Link } from "react-router-dom";
import { loginUser, loginAicUser } from "../store/authSlice";
import { loginSchema } from "../validations/auth.schema";

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { role: "UCI" }
  });

  const onSubmit = async (data) => {
    if (data.role === "AIC") {
      const resultAction = await dispatch(loginAicUser(data));
      if (loginAicUser.fulfilled.match(resultAction)) {
        navigate("/dashboard/aic");
      }
    } else {
      const resultAction = await dispatch(loginUser(data));
      if (loginUser.fulfilled.match(resultAction)) {
        navigate("/dashboard/uci");
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-3xl items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <div className="bg-slate-900 px-6 py-8 text-white sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">Polio Campaign Monitoring</p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-300">Sign in to your UCMO or AIC account.</p>
        </div>
        <div className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Role Selection */}
          <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-700">Sign in as</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer items-center rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50">
              <input
                type="radio"
                value="UCI"
                {...register("role")}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Login as UCMO</span>
            </label>
            <label className="flex cursor-pointer items-center rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50">
              <input
                type="radio"
                value="AIC"
                {...register("role")}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Login as AIC</span>
            </label>
          </div>
          </fieldset>
          {errors.role && (
            <p className="mt-1 text-sm text-red-600 text-center">{errors.role.message}</p>
          )}

          <div>
            <label htmlFor="login-username" className="block text-sm font-medium text-gray-700">
              Username (CNIC)
            </label>
            <input
              type="text"
              id="login-username"
              autoComplete="username"
              {...register("username")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Enter your CNIC"
            />
            {errors.username && (
              <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              id="login-password"
              autoComplete="current-password"
              {...register("password")}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Enter your password"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        
        <div className="mt-4 mb-6 text-center text-sm text-gray-600">
          Don't have an account?{" "}
          <Link to="/register" className="text-blue-600 hover:text-blue-500">
            Register as UCMO
          </Link>
        </div>
        </div>
      </div>
      {/* Temporary testing shortcuts */}
      <aside className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-800">Testing shortcuts</h2>
        <p className="mt-2 break-words">UCMO: 3740637899183</p>
        <p className="mt-1 break-words">AIC: 0987656543422, 5678456434567</p>
        <Link to="/team/login" className="mt-4 inline-flex rounded-md border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50">Field teams Login</Link>
      </aside>
      </div>
    </div>
  );
};

export default LoginPage;
