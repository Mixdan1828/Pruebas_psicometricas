"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import SideNavBar from '../../componentes/SideNavBar';
import { BookOpen, Video, FileText, Download, ShieldCheck, UserCheck, ChevronRight } from 'lucide-react';

interface RecursoAyuda {
  id: string;
  titulo: string;
  descripcion: string;
  tipo: 'pdf' | 'video';
  url: string; // URL pública de Supabase Storage
  portada: string; // Ruta de la imagen en public/images/
}

const recursosPorPerfil: Record<'aplicador' | 'admin', RecursoAyuda[]> = {
  aplicador: [
    {
      id: 'app-pdf-1',
      titulo: 'Manual de Usuario - Módulo Aplicador',
      descripcion: 'Guía paso a paso sobre cómo asignar pruebas, revisar historiales y registrar observaciones de los candidatos.',
      tipo: 'pdf',
      url: 'https://kzkekschzubgcbqwpfpz.supabase.co/storage/v1/object/public/Manuales_y_Videos/Aplicador%20de%20pruebas/Manual%20de%20usuario%20para%20Aplicadores%20de%20pruebas.pdf',
      portada: '/images/Manual_de_usuario_para_Aplicadores_de_pruebas.png',
    },
    {
      id: 'app-vid-1',
      titulo: 'Videotutorial: Cómo asignar y gestionar evaluaciones',
      descripcion: 'Explicación en video sobre el flujo completo de control y seguimiento de pruebas psicométricas.',
      tipo: 'video',
      url: 'https://kzkekschzubgcbqwpfpz.supabase.co/storage/v1/object/public/Manuales_y_Videos/Aplicador%20de%20pruebas/Video%20para%20Aplicador%20de%20pruebas.mp4', 
      portada: '/images/Manual_de_usuario_para_Aplicadores_de_pruebas.png', // Puedes usar la misma o una específica para video
    },
  ],
  admin: [
    {
      id: 'admin-pdf-1',
      titulo: 'Manual de Administración y Control',
      descripcion: 'Documentación técnica para la gestión de accesos, creación de enlaces con tokens y supervisión general.',
      tipo: 'pdf',
      url: 'https://kzkekschzubgcbqwpfpz.supabase.co/storage/v1/object/public/Manuales_y_Videos/Administrador/Manual%20de%20usuario%20para%20Administradores.pdf',
      portada: '/images/Manual_de_usuario_para_Administradores.png',
    },
    {
      id: 'admin-vid-1',
      titulo: 'Videotutorial: Configuración y administración del sistema',
      descripcion: 'Recorrido visual por el panel de control administrativo y manejo de reportes globales.',
      tipo: 'video',
      url: 'https://kzkekschzubgcbqwpfpz.supabase.co/storage/v1/object/public/Manuales_y_Videos/Administrador/Video%20para%20Administradores.mp4', 
      portada: '/images/Manual_de_usuario_para_Administradores.png', // Puedes usar la misma o una específica para video
    },
  ],
};

export default function AyudaPage() {
  const [perfilActivo, setPerfilActivo] = useState<'aplicador' | 'admin'>('aplicador');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  const recursosActuales = recursosPorPerfil[perfilActivo];

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-800 font-sans flex overflow-x-hidden">
      <SideNavBar
        title="Centro de Ayuda"
        role="admin" 
        onToggleCollapse={(collapsed) => setIsSidebarCollapsed(collapsed)}
      />

      <div className={`flex-1 min-h-screen flex flex-col w-full transition-all duration-300 ${isSidebarCollapsed ? 'md:pl-20' : 'md:pl-64'}`}>
        <main className="px-4 md:px-8 py-8 flex-1 w-full max-w-7xl mx-auto">
          
          {/* Breadcrumb */}
          <div className="text-xs text-slate-500 flex items-center gap-1 mb-2">
            <span>Dashboard</span>
            <ChevronRight size={13} />
            <span className="text-[#0d313f] font-semibold">Ayuda y Manuales</span>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-[#0d313f] tracking-tight">
              Centro de Ayuda y Documentación
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Selecciona tu perfil de usuario para consultar los manuales en PDF y videotutoriales explicativos del sistema.
            </p>
          </div>

          {/* Selector de Perfiles (Tabs) */}
          <div className="flex gap-3 mb-8 border-b border-slate-200 pb-4">
            <button
              onClick={() => setPerfilActivo('aplicador')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                perfilActivo === 'aplicador'
                  ? 'bg-[#0d313f] text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <UserCheck size={18} />
              Perfil Aplicador de Pruebas
            </button>
            <button
              onClick={() => setPerfilActivo('admin')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                perfilActivo === 'admin'
                  ? 'bg-[#0d313f] text-white shadow-md'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck size={18} />
              Perfil Administrador
            </button>
          </div>

          {/* Listado de Recursos de Ayuda */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recursosActuales.map((recurso) => (
              <div 
                key={recurso.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Portada del Manual / Recurso */}
                  <div className="w-full h-48 bg-slate-100 rounded-xl overflow-hidden mb-4 relative border border-slate-100 flex items-center justify-center">
                    <Image
                      src={recurso.portada}
                      alt={recurso.titulo}
                      fill
                      className="object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                      recurso.tipo === 'pdf' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {recurso.tipo === 'pdf' ? <FileText size={14} /> : <Video size={14} />}
                      {recurso.tipo === 'pdf' ? 'Manual PDF' : 'Videotutorial'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#0d313f] mb-2">
                    {recurso.titulo}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {recurso.descripcion}
                  </p>
                </div>

                {/* Renderizado condicional según el tipo de recurso */}
                <div className="pt-4 border-t border-slate-100">
                  {recurso.tipo === 'pdf' ? (
                    <div className="flex items-center justify-between gap-3">
                      <a
                        href={recurso.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#0d313f] bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                      >
                        <BookOpen size={16} />
                        Visualizar Manual
                      </a>
                      <a
                        href={recurso.url}
                        download
                        className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#70a444] rounded-xl hover:bg-[#5e8c38] transition-colors"
                        title="Descargar PDF"
                      >
                        <Download size={16} />
                        Descargar
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Reproductor de video integrado */}
                      <div className="w-full rounded-xl overflow-hidden bg-black aspect-video relative shadow-inner">
                        {recurso.url ? (
                          <video
                            src={recurso.url}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          >
                            Tu navegador no soporta la reproducción de videos.
                          </video>
                        ) : (
                          <div className="flex items-center justify-center h-full text-xs text-slate-400 p-4 text-center">
                            Video en proceso de subida o URL pendiente.
                          </div>
                        )}
                      </div>

                      {recurso.url && (
                        <div className="flex justify-end">
                          <a
                            href={recurso.url}
                            download
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                          >
                            <Download size={14} />
                            Descargar video
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

        </main>
      </div>
    </div>
  );
}