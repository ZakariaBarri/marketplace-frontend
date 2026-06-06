/* ─────────────────────────────────────────────────────────────────────────────
   hooks/useProfile.js
   Manages all profile-related state:
     - Fetch profile data (GET /profile)
     - Fetch profile stats (GET /profile/stats)
     - Update profile info (PUT /profile)
     - Change password    (POST /profile/password)
───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  getProfile,
  updateProfile,
  changePassword,
  getProfileStats,
} from "../api/profile.js";

export function useProfile() {
  /* ── Profile data ─────────────────────────────────────────────────────── */
  const [profile, setProfile]           = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError]   = useState("");

  /* ── Stats ────────────────────────────────────────────────────────────── */
  const [stats, setStats]         = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError]   = useState("");

  /* ── Update profile ────────────────────────────────────────────────────── */
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError]     = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");
  const [updateFieldErrors, setUpdateFieldErrors] = useState(null);

  /* ── Change password ───────────────────────────────────────────────────── */
  const [pwLoading, setPwLoading]       = useState(false);
  const [pwError, setPwError]           = useState("");
  const [pwSuccess, setPwSuccess]       = useState("");
  const [pwFieldErrors, setPwFieldErrors] = useState(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  /* ── Fetch profile ────────────────────────────────────────────────────── */
  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError("");
    const { data, error } = await getProfile();
    if (!mountedRef.current) return;
    if (error) {
      setProfileError(error);
    } else {
      setProfile(data);
    }
    setProfileLoading(false);
  }, []);

  /* ── Fetch stats ──────────────────────────────────────────────────────── */
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError("");
    const { data, error } = await getProfileStats();
    if (!mountedRef.current) return;
    if (error) {
      setStatsError(error);
    } else {
      setStats(data);
    }
    setStatsLoading(false);
  }, []);

  /* ── Boot: fetch both in parallel ─────────────────────────────────────── */
  useEffect(() => {
    fetchProfile();
    fetchStats();
  }, [fetchProfile, fetchStats]);

  /* ── Update profile ────────────────────────────────────────────────────── */
  const submitProfileUpdate = useCallback(async ({ name, phone }) => {
    setUpdateLoading(true);
    setUpdateError("");
    setUpdateSuccess("");
    setUpdateFieldErrors(null);

    const { data, error, fieldErrors } = await updateProfile({ name, phone });

    if (!mountedRef.current) return { success: false };

    setUpdateLoading(false);

    if (error) {
      setUpdateError(error);
      if (fieldErrors) setUpdateFieldErrors(fieldErrors);
      return { success: false, error, fieldErrors };
    }

    if (data) setProfile(data);
    setUpdateSuccess("Profil mis à jour avec succès.");

    // Clear success message after 3s
    setTimeout(() => {
      if (mountedRef.current) setUpdateSuccess("");
    }, 3000);

    return { success: true };
  }, []);

  /* ── Change password ───────────────────────────────────────────────────── */
  const submitPasswordChange = useCallback(
    async ({ current_password, new_password, new_password_confirmation }) => {
      setPwLoading(true);
      setPwError("");
      setPwSuccess("");
      setPwFieldErrors(null);

      const { error, fieldErrors } = await changePassword({
        current_password,
        new_password,
        new_password_confirmation,
      });

      if (!mountedRef.current) return { success: false };

      setPwLoading(false);

      if (error) {
        setPwError(error);
        if (fieldErrors) setPwFieldErrors(fieldErrors);
        return { success: false, error, fieldErrors };
      }

      setPwSuccess("Mot de passe modifié avec succès.");

      setTimeout(() => {
        if (mountedRef.current) setPwSuccess("");
      }, 3000);

      return { success: true };
    },
    []
  );

  return {
    /* profile data */
    profile,
    profileLoading,
    profileError,
    refetchProfile: fetchProfile,

    /* stats */
    stats,
    statsLoading,
    statsError,

    /* update profile */
    submitProfileUpdate,
    updateLoading,
    updateError,
    updateSuccess,
    updateFieldErrors,

    /* change password */
    submitPasswordChange,
    pwLoading,
    pwError,
    pwSuccess,
    pwFieldErrors,
  };
}
