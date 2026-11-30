"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, UserPlus, ClipboardCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

interface NotificacionItem {
  id: string;
  titulo: string;
  mensaje: string;
  urlDestino: string;
  fecha?: string;
  tipo: 'registro' | 'prueba';
}

export default function NotificadorTiempoReal() {
  const [listaNotificaciones, setListaNotificaciones] = useState<NotificacionItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tieneAcceso, setTieneAcceso] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    let channel: any;

    const inicializarSistema = async () => {
      try {
        setLoading(true);

        // 1. Obtener usuario autenticado actual
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !isMounted) {
          if (isMounted) setLoading(false);
          return;
        }

        // 2. Verificar rol del usuario en la tabla profiles
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        if (profileError || !profileData) {
          if (isMounted) {
            setTieneAcceso(false);
            setLoading(false);
          }
          return;
        }

        const rolUsuario = profileData.role;

        if (rolUsuario !== 'admin' && rolUsuario !== 'aplicador') {
          if (isMounted) {
            setTieneAcceso(false);
            setLoading(false);
          }
          return;
        }

        if (isMounted) setTieneAcceso(true);

        // 3. Obtener IDs de notificaciones ya descartadas por este usuario
        const { data: descartadasData } = await supabase
          .from('notification_dismissals')
          .select('notification_id')
          .eq('user_id', user.id);

        const idsDescartados = new Set(descartadasData?.map((d) => d.notification_id) || []);
        const notifsIniciales: NotificacionItem[] = [];

        // ==========================================
        // LÓGICA PARA ROL: ADMIN (Nuevos registros)
        // ==========================================
        if (rolUsuario === 'admin') {
          const { data: perfilesRecientes, error: errorPerfiles } = await supabase
            .from('profiles')
            .select('id, full_name, email, created_at')
            .order('created_at', { ascending: false })
            .limit(20);

          if (!errorPerfiles && perfilesRecientes) {
            perfilesRecientes.forEach((perfil: any) => {
              const idNotif = `profile-reg-${perfil.id}`;
              if (!idsDescartados.has(idNotif)) {
                notifsIniciales.push({
                  id: idNotif,
                  titulo: 'Nuevo Registro',
                  mensaje: `El usuario ${perfil.full_name || perfil.email || 'Nuevo integrante'} se ha registrado en el sistema.`,
                  urlDestino: `/dashboard/admin`,
                  fecha: perfil.created_at,
                  tipo: 'registro'
                });
              }
            });
          }

          if (isMounted) {
            notifsIniciales.sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime());
            setListaNotificaciones(notifsIniciales.slice(0, 15));
            setLoading(false);

            // Suscripción Realtime para Admin
            channel = supabase
              .channel('realtime_admin_profiles')
              .on(
                'postgres_changes',
                { event: 'INSERT', schema: 'public', table: 'profiles' },
                (payload) => {
                  const nuevoPerfil = payload.new as any;
                  if (!nuevoPerfil) return;

                  const idNotif = `profile-reg-${nuevoPerfil.id}`;
                  const nuevaNotif: NotificacionItem = {
                    id: idNotif,
                    titulo: 'Nuevo Registro',
                    mensaje: `El usuario ${nuevoPerfil.full_name || nuevoPerfil.email || 'Nuevo integrante'} se ha registrado en el sistema.`,
                    urlDestino: `/dashboard/admin`,
                    fecha: nuevoPerfil.created_at || new Date().toISOString(),
                    tipo: 'registro'
                  };

                  setListaNotificaciones((prev) => {
                    if (prev.some((n) => n.id === nuevaNotif.id)) return prev;
                    return [nuevaNotif, ...prev];
                  });
                }
              )
              .subscribe();
          }
        } 
        
        // ===================================================================
        // LÓGICA PARA ROL: APLICADOR (Pruebas creadas por el usuario logueado)
        // ===================================================================
        else if (rolUsuario === 'aplicador') {
          const { data: resultadosRecientes, error: errorResultados } = await supabase
            .from('candidate_results')
            .select(`
              id,
              status,
              started_at,
              completed_at,
              user_id,
              candidates (full_name, paternal_surname, maternal_surname),
              tests (name)
            `)
            .eq('user_id', user.id) // <-- Filtro clave: solo las creadas por este aplicador
            .in('status', ['en_proceso', 'completo'])
            .order('started_at', { ascending: false })
            .limit(20);

          if (!errorResultados && resultadosRecientes) {
            resultadosRecientes.forEach((res: any) => {
              const idNotif = `candidate-res-${res.id}-${res.status}`;
              if (!idsDescartados.has(idNotif)) {
                const candidatoObj = Array.isArray(res.candidates) ? res.candidates[0] : res.candidates;
                const testObj = Array.isArray(res.tests) ? res.tests[0] : res.tests;

                const nombreCompleto = [
                  candidatoObj?.full_name,
                  candidatoObj?.paternal_surname,
                  candidatoObj?.maternal_surname
                ].filter(Boolean).join(' ') || 'Candidato';

                const nombrePrueba = testObj?.name || 'Prueba psicométrica';
                const esFinalizado = res.status === 'completo';
                const accionTexto = esFinalizado ? 'finalizado' : 'iniciado';

                notifsIniciales.push({
                  id: idNotif,
                  titulo: esFinalizado ? 'Prueba Finalizada' : 'Prueba Iniciada',
                  mensaje: `El candidato ${nombreCompleto} ha ${accionTexto} la prueba ${nombrePrueba}`,
                  urlDestino: `/dashboard/historial_de_pruebas`,
                  fecha: res.completed_at || res.started_at,
                  tipo: 'prueba'
                });
              }
            });
          }

          if (isMounted) {
            notifsIniciales.sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime());
            setListaNotificaciones(notifsIniciales.slice(0, 15));
            setLoading(false);

            // Suscripción Realtime filtrada exclusivamente para las pruebas de este usuario
            channel = supabase
              .channel(`realtime_aplicador_results_${user.id}`)
              .on(
                'postgres_changes',
                { 
                  event: '*', 
                  schema: 'public', 
                  table: 'candidate_results',
                  filter: `user_id=eq.${user.id}` // <-- Filtro en tiempo real por usuario logueado
                },
                async (payload) => {
                  const registroModificado = payload.new as any;
                  if (!registroModificado || !['en_proceso', 'completo'].includes(registroModificado.status)) return;

                  // Consultar datos completos relacionados para armar el mensaje descriptivo
                  const { data: detalleCompleto } = await supabase
                    .from('candidate_results')
                    .select(`
                      id,
                      status,
                      started_at,
                      completed_at,
                      candidates (full_name, paternal_surname, maternal_surname),
                      tests (name)
                    `)
                    .eq('id', registroModificado.id)
                    .single();

                  if (!detalleCompleto) return;

                  const candidatoObj = (detalleCompleto as any).candidates;
                  const testObj = (detalleCompleto as any).tests;

                  const nombreCompleto = [
                    candidatoObj?.full_name,
                    candidatoObj?.paternal_surname,
                    candidatoObj?.maternal_surname
                  ].filter(Boolean).join(' ') || 'Candidato';

                  const nombrePrueba = testObj?.name || 'Prueba';
                  const esFinalizado = detalleCompleto.status === 'completo';
                  const accionTexto = esFinalizado ? 'finalizado' : 'iniciado';
                  const idNotif = `candidate-res-${detalleCompleto.id}-${detalleCompleto.status}`;

                  const nuevaNotif: NotificacionItem = {
                    id: idNotif,
                    titulo: esFinalizado ? 'Prueba Finalizada' : 'Prueba Iniciada',
                    mensaje: `El candidato ${nombreCompleto} ha ${accionTexto} la prueba ${nombrePrueba}`,
                    urlDestino: `/dashboard/historial_de_pruebas`,
                    fecha: detalleCompleto.completed_at || detalleCompleto.started_at || new Date().toISOString(),
                    tipo: 'prueba'
                  };

                  setListaNotificaciones((prev) => {
                    if (prev.some((n) => n.id === nuevaNotif.id)) return prev;
                    return [nuevaNotif, ...prev];
                  });
                }
              )
              .subscribe();
          }
        }

      } catch (err) {
        console.error("Error al inicializar notificaciones:", err);
        if (isMounted) setLoading(false);
      }
    };

    inicializarSistema();

    return () => {
      isMounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  const manejarClickNotificacion = async (n: NotificacionItem) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('notification_dismissals').insert({
          user_id: user.id,
          notification_id: n.id
        });
      }
    } catch (e) {
      console.error("Error al registrar notificación como vista:", e);
    }

    setListaNotificaciones((prev) => prev.filter((item) => item.id !== n.id));
    router.push(n.urlDestino);
    setIsOpen(false);
  };

  const limpiarTodas = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && listaNotificaciones.length > 0) {
        const payloadInserts = listaNotificaciones.map((n) => ({
          user_id: user.id,
          notification_id: n.id
        }));

        await supabase.from('notification_dismissals').upsert(payloadInserts, { onConflict: 'user_id,notification_id' });
      }
    } catch (e) {
      console.error("Error al limpiar notificaciones:", e);
    }

    setListaNotificaciones([]);
  };

  if (!tieneAcceso && !loading) {
    return null;
  }

  const totalNoLeidas = listaNotificaciones.length;

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-slate-100 rounded-full transition-colors relative cursor-pointer flex items-center justify-center text-[#123440]"
        title="Centro de Notificaciones"
      >
        <Bell size={18} />
        {totalNoLeidas > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {totalNoLeidas}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-[998] bg-black/10 sm:hidden" 
            onClick={() => setIsOpen(false)} 
          /> adea    aaa

          <div className="fixed left-4 right-4 mx-auto top-20 max-w-sm sm:absolute sm:inset-auto sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 z-[999] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h4 className="text-xs font-bold text-[#123440] uppercase tracking-wider">
                Notificaciones ({totalNoLeidas})
              </h4>
              {totalNoLeidas > 0 && (
                <button 
                  type="button"
                  onClick={limpiarTodas}
                  className="text-[10px] text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
                >
                  Limpiar todo
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <p className="p-6 text-xs text-slate-400 text-center">Cargando notificaciones...</p>
              ) : listaNotificaciones.length === 0 ? (
                <p className="p-6 text-xs text-slate-400 text-center">No hay nuevas notificaciones.</p>
              ) : (
                listaNotificaciones.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => manejarClickNotificacion(n)}
                    className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 text-left"
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${n.tipo === 'registro' ? 'bg-sky-50 text-sky-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      {n.tipo === 'registro' ? <UserPlus size={16} /> : <ClipboardCheck size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#123440]">{n.titulo}</p>
                      <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{n.mensaje}</p>
                      {n.fecha && (
                        <span className="text-[9px] text-slate-400 mt-1 block font-mono">
                          {new Date(n.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(n.fecha).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}