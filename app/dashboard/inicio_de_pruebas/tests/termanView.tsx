"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle, Timer, AlertTriangle } from 'lucide-react';

interface TermanViewProps {
  testData: any;
  onComplete: (answers: Record<string, any>) => void;
}

const SERIES_DEFINITIONS = [
  { 
    title: "Serie I: Preguntas de opción múltiple", 
    start: 1, 
    end: 16, 
    timeMinutes: 2, 
    instruction: "Lea cada una de las oraciones y seleccione la letra de la opción que mejor complete el sentido de la frase." 
  },
  { 
    title: "Serie II: Juicio", 
    start: 17, 
    end: 27, 
    timeMinutes: 2, 
    instruction: "Lea cada pregunta y seleccione la letra de la opción que exprese el juicio más acertado y lógico de acuerdo con el sentido común." 
  },
  { 
    title: "Serie III: Vocabulario", 
    start: 28, 
    end: 57, 
    timeMinutes: 2, 
    instruction: "Analice las dos palabras de cada reactivo. Seleccione 'Igual' si significan lo mismo o tienen un sentido similar, o 'Opuesto' si sus significados son contrarios." 
  },
  { 
    title: "Serie IV: Selección Lógica", 
    start: 58, 
    end: 75, 
    timeMinutes: 3, 
    instruction: "Seleccione exactamente 2 opciones de la lista que correspondan lógicamente a la categoría o condición solicitada." 
  },
  { 
    title: "Serie V: Aritmética", 
    start: 76, 
    end: 87, 
    timeMinutes: 5, 
    instruction: "Resuelva mentalmente o mediante operaciones el problema matemático planteado y escriba la respuesta numérica correcta (puede usar números enteros, decimales o fracciones como 1/2)." 
  },
  { 
    title: "Serie VI: Juicio Práctico", 
    start: 88, 
    end: 107, 
    timeMinutes: 2, 
    instruction: "Indique si la respuesta o solución propuesta a cada situación práctica es adecuada seleccionando Sí o No." 
  },
  { 
    title: "Serie VII: Analogías", 
    start: 108, 
    end: 127, 
    timeMinutes: 2, 
    instruction: "Analice la relación entre las palabras de la premisa y seleccione la opción que complete correctamente la analogía." 
  },
  { 
    title: "Serie VIII: Ordenación de Oraciones", 
    start: 128, 
    end: 144, 
    timeMinutes: 3, 
    instruction: "Lea las palabras desordenadas, analice mentalmente la oración resultante e indique si el enunciado planteado es Verdadero o Falso." 
  },
  { 
    title: "Serie IX: Clasificación", 
    start: 145, 
    end: 162, 
    timeMinutes: 3, 
    instruction: "De las cinco opciones de cada pregunta, seleccione aquella palabra que no pertenece a la misma categoría o grupo de las demás." 
  },
  { 
    title: "Serie X: Series Numéricas", 
    start: 163, 
    end: 173, 
    timeMinutes: 4, 
    instruction: "Analice la progresión lógica de la serie e introduzca los dos valores (números, decimales o fracciones) que continúan la secuencia." 
  }
];

export default function TermanView({ testData, onComplete }: TermanViewProps) {
  const [currentSeriesIndex, setCurrentSeriesIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, any>>({});
  const hasCompletedRef = useRef(false);
  const [incompleteWarning, setIncompleteWarning] = useState<{
    visible: boolean;
    questions: number[];
    onConfirm: () => void;
  } | null>(null);

  const [seriesTimes, setSeriesTimes] = useState<number[]>(() =>
    SERIES_DEFINITIONS.map(def => def.timeMinutes * 60)
  );

  const currentSeriesDef = SERIES_DEFINITIONS[currentSeriesIndex];
  const timeLeft = seriesTimes[currentSeriesIndex];

  const userAnswersRef = useRef(userAnswers);
  useEffect(() => {
    userAnswersRef.current = userAnswers;
  }, [userAnswers]);

  const timeLeftRef = useRef(timeLeft);
  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  const incompleteSerieIVRef = useRef<number[]>([]);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const allQuestions = useMemo(() => {
    const rawQuestions = testData?.test_questions || [];
    return rawQuestions.map((q: any, index: number) => {
      let parsedContent = q.content_jsonb;
      if (typeof parsedContent === 'string') {
        try {
          parsedContent = JSON.parse(parsedContent);
        } catch {
          parsedContent = {};
        }
      }
      return {
        ...q,
        order_index: Number(q.order_index) || (index + 1),
        content_jsonb: parsedContent || {}
      };
    });
  }, [testData?.test_questions]);

  const finishTest = useCallback(() => {
    if (hasCompletedRef.current) return;

    const incomplete = incompleteSerieIVRef.current;
    if (incomplete.length > 0 && timeLeftRef.current > 0) {
      setIncompleteWarning({
        visible: true,
        questions: incomplete,
        onConfirm: () => {
          setIncompleteWarning(null);
          if (hasCompletedRef.current) return;
          hasCompletedRef.current = true;
          Promise.resolve(onCompleteRef.current(userAnswersRef.current))
            .catch(() => {
              hasCompletedRef.current = false;
            });
        }
      });
      return;
    }

    hasCompletedRef.current = true;
    Promise.resolve(onCompleteRef.current(userAnswersRef.current))
      .catch(() => {
        hasCompletedRef.current = false;
      });
  }, []);

  useEffect(() => {
    if (hasCompletedRef.current) return;

    const timer = setInterval(() => {
      setSeriesTimes((prevTimes) => {
        if (prevTimes[currentSeriesIndex] <= 0) return prevTimes;
        const newTimes = [...prevTimes];
        newTimes[currentSeriesIndex] -= 1;
        return newTimes;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentSeriesIndex]);

  useEffect(() => {
    if (hasCompletedRef.current) return;
    if (seriesTimes[currentSeriesIndex] > 0) return;

    if (currentSeriesIndex < SERIES_DEFINITIONS.length - 1) {
      setCurrentSeriesIndex((prev) => prev + 1);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finishTest();
    }
  }, [seriesTimes, currentSeriesIndex, finishTest]);

  const formatOptionText = useCallback((item: any): string => {
    if (item === null || item === undefined) return '';
    if (typeof item === 'string' || typeof item === 'number') return String(item);
    if (typeof item === 'object') {
      if (item.letra && item.texto) return `${item.letra}) ${item.texto}`;
      if (item.texto) return item.texto;
      if (item.palabra) return item.palabra;
      if (item.enunciado) return item.enunciado;
      if (item.label) return item.label;
      return Object.values(item).filter(v => typeof v === 'string').join(' ');
    }
    return '';
  }, []);

  const handleSelectAnswer = (questionId: string, answer: any) => {
    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: answer
    }));
  };

  // Validación de respuestas según el tipo y rango de la pregunta
  const checkIsAnswered = useCallback((qNum: number, ans: any) => {
    if (ans === undefined || ans === null || ans === '') return false;
    
    // Serie IV (58-75): Debe seleccionar exactamente 2 letras (a,b,c,d,e)
    if (qNum >= 58 && qNum <= 75) {
      return Array.isArray(ans) && ans.length === 2;
    }
    
    // Serie V (76-87): Aritmética -> Validar que contenga texto válido y no esté vacío
    if (qNum >= 76 && qNum <= 87) {
      return String(ans).trim().length > 0;
    }
    
    // Serie VIII (128-144): Debe tener seleccionado V ('v') o F ('f')
    if (qNum >= 128 && qNum <= 144) {
      return Boolean(ans?.verdadFalso);
    }
    
    // Serie X (163-173): Debe tener ambos campos de secuencia numérica/fracción llenos
    if (qNum >= 163 && qNum <= 173) {
      return Boolean(ans?.num1 !== undefined && String(ans?.num1).trim() !== '' && ans?.num2 !== undefined && String(ans?.num2).trim() !== '');
    }
    
    return true;
  }, []);

  const seriesQuestions = useMemo(() => {
    return allQuestions.filter((q: any) => {
      const qNum = q.order_index;
      return qNum >= currentSeriesDef.start && qNum <= currentSeriesDef.end;
    });
  }, [allQuestions, currentSeriesDef]);

  const totalAnsweredGlobal = useMemo(() => {
    return allQuestions.filter((q: any) => checkIsAnswered(q.order_index, userAnswers[q.id])).length;
  }, [allQuestions, userAnswers, checkIsAnswered]);

  const globalProgressPercent = allQuestions.length > 0 ? Math.round((totalAnsweredGlobal / allQuestions.length) * 100) : 0;

  const incompleteSerieIVQuestions = useMemo(() => {
    return allQuestions
      .filter((q: any) => {
        const qNum = q.order_index;
        return qNum >= 58 && qNum <= 75 && !checkIsAnswered(qNum, userAnswers[q.id]);
      })
      .map((q: any) => q.order_index)
      .sort((a: number, b: number) => a - b);
  }, [allQuestions, userAnswers, checkIsAnswered]);

  useEffect(() => {
    incompleteSerieIVRef.current = incompleteSerieIVQuestions;
  }, [incompleteSerieIVQuestions]);

  const handleNextSeries = () => {
    const incomplete = incompleteSerieIVQuestions;
    if (incomplete.length > 0 && timeLeft > 0) {
      setIncompleteWarning({
        visible: true,
        questions: incomplete,
        onConfirm: () => {
          setIncompleteWarning(null);
          if (currentSeriesIndex < SERIES_DEFINITIONS.length - 1) {
            setCurrentSeriesIndex((prev) => prev + 1);
            if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            finishTest();
          }
        }
      });
      return;
    }

    if (currentSeriesIndex < SERIES_DEFINITIONS.length - 1) {
      setCurrentSeriesIndex((prev) => prev + 1);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finishTest();
    }
  };

  const handlePrevSeries = () => {
    if (currentSeriesIndex > 0) {
      setCurrentSeriesIndex((prev) => prev - 1);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-[#F9F9F7] text-slate-800 min-h-screen flex flex-col font-body pb-12">
      {/* HEADER */}
      <header className="sticky top-0 left-0 right-0 z-50 bg-white border-b border-slate-200 shadow-sm py-3 px-6">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="font-headline font-bold text-slate-900 text-base md:text-lg truncate">
            {testData?.name || "Test Terman Merrill"}
          </h1>

          <div className={`flex items-center gap-2 px-4 py-1.5 rounded-xl border-2 shadow-inner transition-all ${
            timeLeft <= 30 ? 'bg-red-100 border-red-500 text-red-900 animate-pulse' : 'bg-amber-100 border-amber-400 text-amber-900'
          }`}>
            <Timer size={20} aria-hidden="true" />
            <span className="font-mono font-extrabold text-lg tracking-wider">
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>
      </header>

      {/* CONTENEDOR PRINCIPAL */}
      <main className="flex-grow max-w-4xl w-full mx-auto px-4 mt-6 space-y-6">
        {incompleteWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-amber-800 text-sm">Preguntas incompletas en Serie IV</h3>
                <p className="text-amber-700 text-xs mt-1">
                  Las siguientes preguntas no tienen las 2 opciones requeridas:{" "}
                  {incompleteWarning.questions.join(', ')}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIncompleteWarning(null)}
                className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Revisar preguntas pendientes
              </button>
              <button
                type="button"
                onClick={incompleteWarning.onConfirm}
                className="text-xs bg-[#416912] text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors"
              >
                Continuar de todos modos
              </button>
            </div>
          </div>
        )}

        {/* TARJETA DE TÍTULO Y NAVEGACIÓN */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="text-center">
            <h2 className="font-headline font-extrabold text-2xl md:text-3xl text-slate-900 mb-1">
              {currentSeriesDef.title}
            </h2>
            <p className="text-slate-500 font-semibold text-sm">
              Preguntas {currentSeriesDef.start} a {currentSeriesDef.end} &bull; Progreso total: {totalAnsweredGlobal}/{allQuestions.length} ({globalProgressPercent}%)
            </p>
          </div>

          {/* APARTADO DE INSTRUCCIONES DE LA SERIE */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
            <span className="font-bold">Instrucciones:</span> {currentSeriesDef.instruction}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePrevSeries}
              disabled={currentSeriesIndex === 0}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold transition-all text-sm ${
                currentSeriesIndex === 0 ? 'opacity-30 cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ChevronLeft size={18} aria-hidden="true" />
              <span className="uppercase tracking-wider hidden sm:inline">Anterior</span>
            </button>

            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Serie {currentSeriesIndex + 1} de {SERIES_DEFINITIONS.length}
            </span>

            {currentSeriesIndex < SERIES_DEFINITIONS.length - 1 ? (
              <button
                type="button"
                onClick={handleNextSeries}
                className="flex items-center gap-2 bg-[#BEEE89] text-[#001E28] hover:bg-[#a8e070] font-bold rounded-xl px-4 py-2.5 transition-all shadow-sm text-sm"
              >
                <span className="uppercase tracking-wider hidden sm:inline">Siguiente</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTest}
                className="flex items-center gap-2 bg-[#416912] text-white hover:bg-green-700 font-bold rounded-xl px-4 py-2.5 transition-all shadow-sm text-sm"
              >
                <span className="uppercase tracking-wider">Finalizar</span>
                <CheckCircle size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* LISTA DE PREGUNTAS DE LA SERIE */}
        {seriesQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center text-slate-500">
            No se encontraron preguntas cargadas para esta serie específica en la base de datos.
          </div>
        ) : (
          seriesQuestions.map((q: any) => {
            const qNum = q.order_index;
            const content = q.content_jsonb;
            const ans = userAnswers[q.id];
            const isAnswered = checkIsAnswered(qNum, ans);
            const currentSelected: string[] = Array.isArray(ans) ? ans : [];
            
            const opciones = content.opciones || content.options || content.choices || [];
            const questionTitle = formatOptionText(content.pregunta || content.text || content.enunciado || content.title) || 
              ((qNum >= 28 && qNum <= 57) ? "¿Las siguientes palabras son Iguales u Opuestas?" : `Pregunta ${qNum}`);

            return (
              <div key={q.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold uppercase tracking-wider">
                    PREGUNTA {qNum}
                  </span>
                  {qNum >= 58 && qNum <= 75 ? (
                    currentSelected.length === 2 ? (
                      <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-3 py-1 rounded-full">
                        Respuesta registrada
                      </span>
                    ) : currentSelected.length === 1 ? (
                      <span className="text-xs bg-amber-100 text-amber-800 font-semibold px-3 py-1 rounded-full">
                        Falta 1 opción
                      </span>
                    ) : (
                      <span className="text-xs bg-slate-100 text-slate-500 font-semibold px-3 py-1 rounded-full">
                        Sin seleccionar
                      </span>
                    )
                  ) : (
                    isAnswered && (
                      <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-3 py-1 rounded-full">
                        Respuesta registrada
                      </span>
                    )
                  )}
                </div>

                <h3 className="text-lg md:text-xl text-slate-900 font-semibold mb-6">
                  {questionTitle}
                </h3>

                {/* 1. Series 1-16 y 108-127: Opción múltiple guardando minúsculas a, b, c, d */}
                {(((qNum >= 1 && qNum <= 16) || (qNum >= 108 && qNum <= 127))) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {opciones.map((op: any, opIndex: number) => {
                      const letter = String.fromCharCode(97 + opIndex);
                      const label = formatOptionText(op);
                      const isSelected = ans === letter;

                      return (
                        <button
                          key={opIndex}
                          type="button"
                          onClick={() => handleSelectAnswer(q.id, letter)}
                          className={`flex items-center p-4 border-2 rounded-xl text-left transition-all ${
                            isSelected ? 'bg-[#BEEE89]/30 border-[#416912]' : 'bg-slate-50 hover:bg-slate-100 border-transparent'
                          }`}
                        >
                          <span className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm mr-3 uppercase ${
                            isSelected ? 'bg-[#416912] text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {letter}
                          </span>
                          <span className="font-medium text-slate-800">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 2. Series 17-27: Opción múltiple estándar a, b, c */}
                {((qNum >= 17 && qNum <= 27)) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {opciones.map((op: any, opIndex: number) => {
                      const letter = String.fromCharCode(97 + opIndex);
                      const label = formatOptionText(op);
                      const isSelected = ans === letter;

                      return (
                        <button
                          key={opIndex}
                          type="button"
                          onClick={() => handleSelectAnswer(q.id, letter)}
                          className={`flex items-center p-4 border-2 rounded-xl text-left transition-all ${
                            isSelected ? 'bg-[#BEEE89]/30 border-[#416912]' : 'bg-slate-50 hover:bg-slate-100 border-transparent'
                          }`}
                        >
                          <span className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm mr-3 uppercase ${
                            isSelected ? 'bg-[#416912] text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {letter}
                          </span>
                          <span className="font-medium text-slate-800">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 3. Serie III (28-57): Vocabulario -> Guarda 'i' (igual) o 'o' (opuesto) */}
                {(qNum >= 28 && qNum <= 57) && (() => {
                  const p1 = formatOptionText(content.palabra_1 || content.palabra1 || content.p1);
                  const p2 = formatOptionText(content.palabra_2 || content.palabra2 || content.p2);
                  const palabrasArr = Array.isArray(content.palabras) ? content.palabras : null;

                  return (
                    <div className="space-y-4">
                      {(p1 || p2) ? (
                        <div className="text-center p-3 bg-slate-50 rounded-xl border border-slate-200 font-bold text-lg text-slate-800">
                          {p1} <span className="text-[#416912] mx-2">&mdash;</span> {p2}
                        </div>
                      ) : palabrasArr && (
                        <div className="text-center p-3 bg-slate-50 rounded-xl border border-slate-200 font-bold text-lg text-slate-800">
                          {palabrasArr.map(formatOptionText).join(' — ')}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { label: 'Igual', value: 'i' },
                          { label: 'Opuesto', value: 'o' }
                        ].map((op) => (
                          <button
                            key={op.value}
                            type="button"
                            onClick={() => handleSelectAnswer(q.id, op.value)}
                            className={`p-3 rounded-xl border-2 text-center font-bold transition-all ${
                              ans === op.value ? 'bg-[#BEEE89]/30 border-[#416912] text-slate-900' : 'bg-slate-50 hover:bg-slate-100 border-transparent text-slate-700'
                            }`}
                          >
                            {op.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* 4. Serie IV (58-75): Selección Lógica -> Selecciona 2 letras de 'a,b,c,d,e' */}
                {(qNum >= 58 && qNum <= 75) && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {opciones.map((op: any, opIndex: number) => {
                        const letter = String.fromCharCode(97 + opIndex);
                        const label = formatOptionText(op);
                        const currentSelectedLocal: string[] = Array.isArray(ans) ? ans : [];
                        const isChecked = currentSelectedLocal.includes(letter);

                        const handleCheckboxClick = () => {
                          if (isChecked) {
                            handleSelectAnswer(q.id, currentSelectedLocal.filter(item => item !== letter));
                          } else {
                            if (currentSelectedLocal.length < 2) {
                              handleSelectAnswer(q.id, [...currentSelectedLocal, letter]);
                            } else {
                              handleSelectAnswer(q.id, [currentSelectedLocal[1], letter]);
                            }
                          }
                        };

                        return (
                          <button
                            key={opIndex}
                            type="button"
                            onClick={handleCheckboxClick}
                            className={`flex items-center p-4 rounded-xl border-2 text-left transition-all ${
                              isChecked ? 'bg-[#BEEE89]/30 border-[#416912]' : 'bg-slate-50 hover:bg-slate-100 border-transparent'
                            }`}
                          >
                            <span className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm mr-3 uppercase ${
                              isChecked ? 'bg-[#416912] text-white' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {letter}
                            </span>
                            <span className="font-medium text-slate-800">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div role="status" aria-live="polite" className="mt-4 p-3 rounded-lg text-sm font-medium">
                      {currentSelected.length === 0 ? (
                        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg">
                          Debes seleccionar 2 opciones para esta pregunta (0/2 seleccionadas).
                        </div>
                      ) : currentSelected.length === 1 ? (
                        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg">
                          Falta seleccionar 1 opción más (1/2 seleccionadas). Debes escoger ambas respuestas.
                        </div>
                      ) : (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-lg">
                          Listo: 2/2 opciones seleccionadas.
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* 5. Serie V (76-87): Aritmética */}
                {(qNum >= 76 && qNum <= 87) && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      className="w-full border-2 border-slate-200 rounded-xl p-3 bg-slate-50 focus:bg-white focus:border-[#416912] focus:outline-none font-mono text-lg"
                      placeholder="Escribe el resultado (ej. 25, 3.5, 1/2)..."
                      value={ans || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9./\-]/g, '');
                        handleSelectAnswer(q.id, val);
                      }}
                    />
                    <p className="text-xs text-slate-400 font-medium">
                      Puede ingresar números enteros, decimales o fracciones utilizando la barra (ej: <span className="font-mono">1/2</span>).
                    </p>
                  </div>
                )}

                {/* 6. Serie VI (88-107): Juicio Práctico */}
                {(qNum >= 88 && qNum <= 107) && (
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: 'Sí', value: 'si' },
                      { label: 'No', value: 'no' }
                    ].map((op) => (
                      <button
                        key={op.value}
                        type="button"
                        onClick={() => handleSelectAnswer(q.id, op.value)}
                        className={`p-3 rounded-xl border-2 text-center font-bold transition-all ${
                          ans === op.value ? 'bg-[#BEEE89]/30 border-[#416912] text-slate-900' : 'bg-slate-50 hover:bg-slate-100 border-transparent text-slate-700'
                        }`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* 7. Serie VIII (128-144): Ordenar oración */}
                {(qNum >= 128 && qNum <= 144) && (() => {
                  const rawOracion = content.oracion_desordenada || content.oracion || "";
                  const oracionTexto = typeof rawOracion === 'string' ? rawOracion : formatOptionText(rawOracion);
                  const currentObj = (typeof ans === 'object' && ans !== null) ? ans : {};

                  return (
                    <div className="space-y-4">
                      {oracionTexto && (
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-center font-bold text-amber-900 text-lg">
                          &quot;{oracionTexto}&quot;
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { label: 'Verdadero', value: 'v' },
                          { label: 'Falso', value: 'f' }
                        ].map((op) => (
                          <button
                            key={op.value}
                            type="button"
                            onClick={() => handleSelectAnswer(q.id, { ...currentObj, verdadFalso: op.value })}
                            className={`p-4 rounded-xl border-2 text-center font-bold transition-all text-base ${
                              currentObj.verdadFalso === op.value ? 'bg-[#BEEE89]/30 border-[#416912] text-slate-900' : 'bg-slate-50 hover:bg-slate-100 border-transparent text-slate-700'
                            }`}
                          >
                            {op.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* 8. Serie IX (145-162): Opción múltiple a, b, c, d, e */}
                {(qNum >= 145 && qNum <= 162) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {opciones.map((op: any, opIndex: number) => {
                      const letter = String.fromCharCode(97 + opIndex);
                      const label = formatOptionText(op);
                      const isSelected = ans === letter;

                      return (
                        <button
                          key={opIndex}
                          type="button"
                          onClick={() => handleSelectAnswer(q.id, letter)}
                          className={`flex items-center p-4 border-2 rounded-xl text-left transition-all ${
                            isSelected ? 'bg-[#BEEE89]/30 border-[#416912]' : 'bg-slate-50 hover:bg-slate-100 border-transparent'
                          }`}
                        >
                          <span className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm mr-3 uppercase ${
                            isSelected ? 'bg-[#416912] text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {letter}
                          </span>
                          <span className="font-medium text-slate-800">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 9. Serie X (163-173): Secuencias numéricas / fracciones */}
                {(qNum >= 163 && qNum <= 173) && (() => {
                  const secuencia = 
                    content.secuencia || 
                    content.numeros || 
                    content.opciones || 
                    content.options || 
                    content.pregunta || 
                    content.texto || 
                    content.text || 
                    content.enunciado || 
                    (typeof content === 'string' ? content : '');

                  let textoSecuencia = '';
                  if (Array.isArray(secuencia)) {
                    textoSecuencia = secuencia.map(formatOptionText).join(', ');
                  } else if (typeof secuencia === 'object' && secuencia !== null) {
                    textoSecuencia = Object.values(secuencia).map(formatOptionText).join(', ');
                  } else {
                    textoSecuencia = String(secuencia || '');
                  }

                  const currentObj = (typeof ans === 'object' && ans !== null) ? ans : {};

                  return (
                    <div className="space-y-4">
                      {textoSecuencia ? (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center font-mono font-bold text-xl text-slate-900 tracking-wider">
                          {textoSecuencia}
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center text-amber-800 text-sm">
                          Secuencia numérica (Pregunta {qNum})
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-4">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Primer valor (ej. 1/2, 3.5)"
                          className="w-full border-2 border-slate-200 rounded-xl p-3 bg-slate-50 focus:bg-white focus:border-[#416912] focus:outline-none font-mono font-bold text-center"
                          value={currentObj.num1 ?? ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9./\-]/g, '');
                            handleSelectAnswer(q.id, { ...currentObj, num1: val });
                          }}
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="Segundo valor (ej. 3/4, 10.2)"
                          className="w-full border-2 border-slate-200 rounded-xl p-3 bg-slate-50 focus:bg-white focus:border-[#416912] focus:outline-none font-mono font-bold text-center"
                          value={currentObj.num2 ?? ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9./\-]/g, '');
                            handleSelectAnswer(q.id, { ...currentObj, num2: val });
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}