import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { registerUciSchema } from "../validations/auth.schema";
import { authService } from "../services/auth.service";
import { prepareImage } from "../../../utils/imageUpload";

const RegisterPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [profileImage, setProfileImage] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerUciSchema),
    defaultValues: {
      isGovtEmployee: undefined,
    },
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      // Ensure boolean conversion for the select input
      const payload = {
        ...data,
        isGovtEmployee: data.isGovtEmployee === "true",
        ...(profileImage ? { profileImage: profileImage.data, profileImageFileName: profileImage.fileName } : {})
      };
      await authService.registerUCI(payload);
      toast.success("UCMO registered successfully. Please login.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const selectProfileImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image file"); return; }
    try {
      setProfileImage({ data: await prepareImage(file), fileName: file.name });
    } catch (error) {
      toast.error(error.message || "Unable to prepare the profile image");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <div className="bg-slate-900 px-6 py-8 text-white sm:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">Polio Campaign Monitoring</p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">UCMO Registration</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Union Council Medical Officer: create an account and enter union council details to get started.</p>
        </div>
        <div className="p-6 sm:p-10">
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="border-b border-slate-200 pb-3 text-lg font-semibold text-slate-900">Personal Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">UCMO Number</label>
                <input
                  type="text"
                  placeholder="e.g. 01"
                  {...register("uciNo")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.uciNo && <p className="mt-1 text-sm text-red-600">{errors.uciNo.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">UCMO Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  {...register("uciName")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.uciName && <p className="mt-1 text-sm text-red-600">{errors.uciName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">CNIC (Username)</label>
                <input
                  type="text"
                  placeholder="Enter your CNIC number"
                  autoComplete="username"
                  {...register("username")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.username && <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  {...register("password")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. 03001234567"
                  autoComplete="tel"
                  {...register("phoneNumber")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.phoneNumber && <p className="mt-1 text-sm text-red-600">{errors.phoneNumber.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gender</label>
                  <select
                    {...register("gender")}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                  {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Govt Employee?</label>
                  <select
                    {...register("isGovtEmployee")}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="">Select employment status</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                  {errors.isGovtEmployee && <p className="mt-1 text-sm text-red-600">{errors.isGovtEmployee.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Profile Image <span className="font-normal text-gray-500">(Optional)</span></label>
                <input type="file" accept="image/*" onChange={selectProfileImage} className="mt-1 block w-full text-sm text-gray-600 file:mr-3 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700" />
                {profileImage && <div className="mt-3 flex items-center gap-3"><img src={profileImage.data} alt="Selected profile" className="h-14 w-14 rounded-full object-cover" /><button type="button" onClick={() => setProfileImage(null)} className="text-sm font-medium text-red-600 hover:text-red-700">Remove image</button></div>}
              </div>
            </div>

            {/* Union Council Information */}
            <div className="space-y-4">
              <h3 className="border-b border-slate-200 pb-3 text-lg font-semibold text-slate-900">Union Council Details</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">UC Number</label>
                <input
                  type="text"
                  placeholder="e.g. 01"
                  {...register("ucNumber")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.ucNumber && <p className="mt-1 text-sm text-red-600">{errors.ucNumber.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">UC Name</label>
                <input
                  type="text"
                  placeholder="Enter union council name"
                  {...register("ucName")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.ucName && <p className="mt-1 text-sm text-red-600">{errors.ucName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Town/Tehsil</label>
                <input
                  type="text"
                  placeholder="Enter town or tehsil"
                  {...register("townTehsil")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.townTehsil && <p className="mt-1 text-sm text-red-600">{errors.townTehsil.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">District</label>
                <input
                  type="text"
                  placeholder="Enter district"
                  {...register("district")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.district && <p className="mt-1 text-sm text-red-600">{errors.district.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Province</label>
                <input
                  type="text"
                  placeholder="Enter province"
                  {...register("province")}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {errors.province && <p className="mt-1 text-sm text-red-600">{errors.province.message}</p>}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50 sm:w-auto sm:min-w-48"
            >
              {loading ? "Registering..." : "Register"}
            </button>
          </div>
        </form>
        
        <div className="mt-6 text-sm text-gray-600">
          Already have an account?{" "}
          <Link to="/login" className="text-blue-600 hover:text-blue-500">
            Sign in
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
