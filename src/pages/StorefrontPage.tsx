import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, formatCurrency } from '../services/api';
import type { CatalogResponse, Order, QuoteResponse } from '../types';
import {
  IconChevronLeft,
  IconChevronRight,
  IconMinus,
  IconPlus,
} from '../components/Icons';

type WizardStepId = 'variety' | 'size' | 'pack' | 'flavors' | 'confirm';

function formatFlavorForBase(
  name: string,
  base: 'jamon' | 'queso' | null
): string {
  if (base === 'queso' && name.startsWith('Jamón y ')) {
    return `Queso y ${name.slice('Jamón y '.length)}`;
  }
  if (base === 'jamon' && name.startsWith('Queso y ')) {
    return `Jamón y ${name.slice('Queso y '.length)}`;
  }
  return name;
}

export const StorefrontPage: React.FC = () => {
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Wizard state
  const [step, setStep] = useState<WizardStepId>('variety');
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [stepKey, setStepKey] = useState(0);
  const [stepError, setStepError] = useState('');
  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>(
    {}
  );

  const varietyRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef<HTMLDivElement | null>(null);
  const packRef = useRef<HTMLDivElement | null>(null);
  const baseRef = useRef<HTMLDivElement | null>(null);
  const flavorsRef = useRef<HTMLDivElement | null>(null);

  // Selections
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [selectedPackId, setSelectedPackId] = useState<number | null>(null);
  const [boardsByFlavor, setBoardsByFlavor] = useState<Record<number, number>>(
    {}
  );
  const [basePreference, setBasePreference] = useState<'jamon' | 'queso' | null>(
    null
  );
  const [paymentMode, setPaymentMode] = useState<'deposit' | 'full'>('full');

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoting, setQuoting] = useState(false);

  // Checkout fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'delivery'>(
    'pickup'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    apiRequest<CatalogResponse>('/catalog')
      .then((data) => {
        setCatalog(data);
        if (data.settings) {
          if (data.settings.allowDeposit && !data.settings.allowFullPayment) {
            setPaymentMode('deposit');
          } else {
            setPaymentMode('full');
          }
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const activeCategory = useMemo(
    () =>
      catalog?.flavorCategories.find((c) => c.id === selectedCategoryId) ??
      null,
    [catalog, selectedCategoryId]
  );

  const activeSize = useMemo(
    () => catalog?.sizes.find((s) => s.id === selectedSizeId) ?? null,
    [catalog, selectedSizeId]
  );

  // Sizes that have at least one pack priced for the selected category
  const availableSizes = useMemo(() => {
    if (!catalog || !selectedCategoryId) return [];
    return catalog.sizes.filter((size) =>
      catalog.sizePacks.some(
        (pack) =>
          pack.sizeId === size.id &&
          pack.unitsCount % Math.max(1, size.unitsPerBoard) === 0 &&
          catalog.packPrices.some(
            (pp) =>
              pp.sizePackId === pack.id && pp.categoryId === selectedCategoryId
          )
      )
    );
  }, [catalog, selectedCategoryId]);

  const availablePacksWithPrice = useMemo(() => {
    if (!catalog || !activeSize || !selectedCategoryId) return [];
    return catalog.sizePacks
      .filter(
        (p) =>
          p.sizeId === activeSize.id &&
          p.unitsCount % Math.max(1, activeSize.unitsPerBoard) === 0
      )
      .map((pack) => {
        const packPrice = catalog.packPrices.find(
          (pp) =>
            pp.sizePackId === pack.id && pp.categoryId === selectedCategoryId
        );
        return packPrice ? { pack, price: Number(packPrice.price) } : null;
      })
      .filter(
        (
          entry
        ): entry is {
          pack: CatalogResponse['sizePacks'][0];
          price: number;
        } => entry !== null
      );
  }, [catalog, activeSize, selectedCategoryId]);

  const activePack = useMemo(
    () =>
      availablePacksWithPrice.find((entry) => entry.pack.id === selectedPackId)
        ?.pack ?? null,
    [availablePacksWithPrice, selectedPackId]
  );

  const requiredBoards = useMemo(() => {
    if (!activePack || !activeSize || activeSize.unitsPerBoard < 1) return 0;
    return activePack.unitsCount / activeSize.unitsPerBoard;
  }, [activePack, activeSize]);

  const selectableFlavors = useMemo(() => {
    if (!catalog || !activeCategory || !activeCategory.allowsFlavorSelection) {
      return [];
    }
    const matching = catalog.flavors.filter(
      (f) => f.categoryId === activeCategory.id
    );
    return matching.length > 0 ? matching : catalog.flavors;
  }, [catalog, activeCategory]);

  const selectedItems = useMemo(
    () =>
      Object.entries(boardsByFlavor)
        .filter(([, count]) => count > 0)
        .map(([flavorId, boardsCount]) => ({
          flavorId: Number(flavorId),
          boardsCount,
        })),
    [boardsByFlavor]
  );

  const totalSelectedBoards = useMemo(
    () => selectedItems.reduce((acc, item) => acc + item.boardsCount, 0),
    [selectedItems]
  );

  const remainingBoards = Math.max(0, requiredBoards - totalSelectedBoards);

  // Ordered steps depending on whether variety allows flavor selection
  const stepsOrder: WizardStepId[] = useMemo(() => {
    if (activeCategory?.allowsFlavorSelection) {
      return ['variety', 'size', 'pack', 'flavors', 'confirm'];
    }
    return ['variety', 'size', 'pack', 'confirm'];
  }, [activeCategory]);

  const currentStepIndex = stepsOrder.indexOf(step);
  const totalSteps = stepsOrder.length;

  const goToStep = (target: WizardStepId, dir: 'next' | 'prev') => {
    setStepError('');
    setInvalidFields({});
    setDirection(dir);
    setStepKey((k) => k + 1);
    setStep(target);
  };

  const scrollToRef = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleNext = () => {
    if (step === 'variety' && !selectedCategoryId) {
      setInvalidFields({ variety: true });
      setStepError('Elegí una variedad para continuar.');
      scrollToRef(varietyRef);
      return;
    }

    if (step === 'size' && !selectedSizeId) {
      setInvalidFields({ size: true });
      setStepError('Elegí un tamaño para continuar.');
      scrollToRef(sizeRef);
      return;
    }

    if (step === 'pack' && !selectedPackId) {
      setInvalidFields({ pack: true });
      setStepError('Elegí una cantidad para continuar.');
      scrollToRef(packRef);
      return;
    }

    if (step === 'flavors') {
      const missingBase = !basePreference;
      const missingBoards = remainingBoards > 0;
      if (missingBase || missingBoards) {
        setInvalidFields({
          base: missingBase,
          flavors: missingBoards,
        });
        if (missingBase && missingBoards) {
          setStepError(
            `Elegí la base (Jamón o Queso) y completá las ${remainingBoards} ${
              remainingBoards === 1 ? 'plancha faltante' : 'planchas faltantes'
            }.`
          );
          scrollToRef(baseRef);
        } else if (missingBase) {
          setStepError('Elegí si querés Base de Jamón o Base de Queso.');
          scrollToRef(baseRef);
        } else {
          setStepError(
            `Te falta elegir ${remainingBoards} ${
              remainingBoards === 1 ? 'plancha' : 'planchas'
            } para completar tu pedido.`
          );
          scrollToRef(flavorsRef);
        }
        return;
      }
    }

    const nextIdx = currentStepIndex + 1;
    if (nextIdx < stepsOrder.length) {
      goToStep(stepsOrder[nextIdx], 'next');
    }
  };

  const handleBack = () => {
    const prevIdx = currentStepIndex - 1;
    if (prevIdx >= 0) {
      goToStep(stepsOrder[prevIdx], 'prev');
    }
  };

  const readyToQuote = useMemo(() => {
    if (!selectedSizeId || !selectedPackId || !activeCategory) return false;
    if (!activeCategory.allowsFlavorSelection) return true;
    return requiredBoards > 0 && totalSelectedBoards === requiredBoards;
  }, [
    selectedSizeId,
    selectedPackId,
    activeCategory,
    requiredBoards,
    totalSelectedBoards,
  ]);

  useEffect(() => {
    if (!readyToQuote || !selectedSizeId || !selectedPackId || !selectedCategoryId) {
      setQuote(null);
      return;
    }

    let cancelled = false;
    setQuoting(true);
    apiRequest<QuoteResponse>('/catalog/quote', {
      method: 'POST',
      body: JSON.stringify({
        sizeId: selectedSizeId,
        packId: selectedPackId,
        categoryId: selectedCategoryId,
        paymentMode,
        items: activeCategory?.allowsFlavorSelection ? selectedItems : undefined,
      }),
    })
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch(() => {
        if (!cancelled) setQuote(null);
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    readyToQuote,
    selectedSizeId,
    selectedPackId,
    selectedCategoryId,
    paymentMode,
    selectedItems,
    activeCategory,
  ]);

  const handleSelectVariety = (categoryId: number) => {
    setStepError('');
    setInvalidFields((prev) => ({ ...prev, variety: false }));
    if (selectedCategoryId !== categoryId) {
      setSelectedCategoryId(categoryId);
      setSelectedSizeId(null);
      setSelectedPackId(null);
      setBoardsByFlavor({});
      setBasePreference(null);
    }
  };

  const handleSelectSize = (sizeId: number) => {
    setStepError('');
    setInvalidFields((prev) => ({ ...prev, size: false }));
    if (selectedSizeId !== sizeId) {
      setSelectedSizeId(sizeId);
      setSelectedPackId(null);
      setBoardsByFlavor({});
    }
  };

  const handleSelectPack = (packId: number) => {
    setStepError('');
    setInvalidFields((prev) => ({ ...prev, pack: false }));
    if (selectedPackId !== packId) {
      setSelectedPackId(packId);
      setBoardsByFlavor({});
    }
  };

  const adjustFlavorBoards = (flavorId: number, delta: number) => {
    setStepError('');
    setInvalidFields((prev) => ({ ...prev, flavors: false }));
    setBoardsByFlavor((prev) => {
      const current = prev[flavorId] ?? 0;
      if (delta > 0 && remainingBoards <= 0) return prev;
      const nextVal = Math.max(0, current + delta);
      return { ...prev, [flavorId]: nextVal };
    });
  };

  const fillRemainingWithFlavor = (flavorId: number) => {
    if (remainingBoards <= 0) return;
    setStepError('');
    setInvalidFields((prev) => ({ ...prev, flavors: false }));
    setBoardsByFlavor((prev) => ({
      ...prev,
      [flavorId]: (prev[flavorId] ?? 0) + remainingBoards,
    }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!readyToQuote || !selectedSizeId || !selectedPackId || !selectedCategoryId) {
      setSubmitError('Completá todos los pasos antes de confirmar.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        order: Order;
        mercadoPagoConfigured: boolean;
        initPoint: string | null;
      }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail: customerEmail || null,
          deliveryType,
          deliveryAddress: deliveryType === 'delivery' ? deliveryAddress : null,
          scheduledFor,
          basePreference: activeCategory?.allowsFlavorSelection
            ? basePreference
            : null,
          notes: notes || null,
          sizeId: selectedSizeId,
          packId: selectedPackId,
          categoryId: selectedCategoryId,
          paymentMode,
          items: activeCategory?.allowsFlavorSelection ? selectedItems : undefined,
        }),
      });

      if (res.initPoint) {
        window.location.href = res.initPoint;
      } else {
        navigate(
          `/pedido-confirmado?code=${encodeURIComponent(res.order.orderCode)}`
        );
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo enviar el pedido.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="store-main">
        <p>Cargando catálogo...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="store-main">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const settings = catalog?.settings;
  const hasCatalog =
    catalog &&
    catalog.flavorCategories.length > 0 &&
    catalog.sizes.length > 0 &&
    catalog.sizePacks.length > 0 &&
    catalog.packPrices.length > 0;

  return (
    <div>
      <header className="store-header">
        <div className="store-header-inner">
          <div className="store-brand">
            <span className="store-brand-title">
              {settings?.storeName || 'Sándwiches de Miga'}
            </span>
            {settings?.openingHours && (
              <span className="store-brand-sub">{settings.openingHours}</span>
            )}
          </div>
        </div>
      </header>

      <main className="store-main">
        {!hasCatalog ? (
          <div className="wizard-container">
            <div className="card">
              <div className="card-body">
                <h2 style={{ marginTop: 0 }}>Catálogo en preparación</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
                  Todavía no se cargaron las opciones disponibles. Volvé a
                  intentar en unos minutos.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="wizard-container">
            <div className="triple-notice">
              Todos nuestros sándwiches de miga se elaboran exclusivamente en
              versión triple.
            </div>

            {/* Progress Header */}
            <div className="wizard-progress-wrap">
              <div className="wizard-progress-meta">
                <span>
                  Paso {currentStepIndex + 1} de {totalSteps}
                </span>
                {activeCategory && step !== 'variety' && (
                  <span>
                    {activeCategory.name}
                    {activeSize ? ` · ${activeSize.name}` : ''}
                    {activePack ? ` · ${activePack.label}` : ''}
                  </span>
                )}
              </div>
              <div className="pack-progress-bar">
                <div
                  className={`pack-progress-fill ${
                    step === 'confirm' ? 'complete' : ''
                  }`}
                  style={{
                    width: `${((currentStepIndex + 1) / totalSteps) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="wizard-viewport">
              <div
                key={stepKey}
                className={`card ${
                  direction === 'next'
                    ? 'wizard-slide-next'
                    : 'wizard-slide-prev'
                }`}
              >
                <div className="card-body">
                  {/* STEP 1: VARIETY / SABOR */}
                  {step === 'variety' && (
                    <div>
                      <h1 className="wizard-step-title">
                        ¿Qué tipo de sándwiches querés?
                      </h1>
                      <p className="wizard-step-sub">
                        Elegí una opción para comenzar tu pedido.
                      </p>

                      <div
                        ref={varietyRef}
                        className={`menu-lines-list ${
                          invalidFields.variety ? 'field-error-ring' : ''
                        }`}
                      >
                        {catalog.flavorCategories.map((cat) => {
                          const catFlavors = catalog.flavors.filter(
                            (f) => f.categoryId === cat.id
                          );
                          const isSelected = selectedCategoryId === cat.id;

                          return (
                            <button
                              type="button"
                              key={cat.id}
                              className={`menu-line-btn ${
                                isSelected ? 'selected' : ''
                              }`}
                              onClick={() => handleSelectVariety(cat.id)}
                            >
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                                  {cat.name}
                                </div>
                                {cat.description && (
                                  <div className="helper-text" style={{ marginTop: 2 }}>
                                    {cat.description}
                                  </div>
                                )}
                                {!cat.allowsFlavorSelection &&
                                  catFlavors.length > 0 && (
                                    <div className="helper-text" style={{ marginTop: 4 }}>
                                      Incluye:{' '}
                                      {catFlavors.map((f) => f.name).join(', ')}
                                    </div>
                                  )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {stepError && (
                        <div className="alert alert-error" style={{ marginTop: 14 }}>
                          {stepError}
                        </div>
                      )}

                      <div className="wizard-footer" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleNext}
                        >
                          Siguiente <IconChevronRight />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: SIZE */}
                  {step === 'size' && (
                    <div>
                      <h1 className="wizard-step-title">Elegí el tamaño</h1>
                      <p className="wizard-step-sub">
                        Seleccioná el tamaño de los sándwiches para{' '}
                        <strong>{activeCategory?.name}</strong>.
                      </p>

                      <div
                        ref={sizeRef}
                        className={`option-grid ${
                          invalidFields.size ? 'field-error-ring' : ''
                        }`}
                      >
                        {availableSizes.map((size) => (
                          <button
                            type="button"
                            key={size.id}
                            className={`option-card ${
                              selectedSizeId === size.id ? 'selected' : ''
                            }`}
                            onClick={() => handleSelectSize(size.id)}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                              }}
                            >
                              {size.imageUrl && (
                                <img
                                  src={size.imageUrl}
                                  alt={size.name}
                                  className="thumb-sm"
                                />
                              )}
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                                  {size.name}
                                </div>
                                {size.description && (
                                  <div className="helper-text" style={{ marginTop: 2 }}>
                                    {size.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>

                      {stepError && (
                        <div className="alert alert-error" style={{ marginTop: 14 }}>
                          {stepError}
                        </div>
                      )}

                      <div className="wizard-footer">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleBack}
                        >
                          <IconChevronLeft /> Volver
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleNext}
                        >
                          Siguiente <IconChevronRight />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: QUANTITY */}
                  {step === 'pack' && (
                    <div>
                      <h1 className="wizard-step-title">Elegí la cantidad</h1>
                      <p className="wizard-step-sub">
                        Presentaciones disponibles para{' '}
                        <strong>
                          {activeCategory?.name} · {activeSize?.name}
                        </strong>
                        .
                      </p>

                      <div
                        ref={packRef}
                        className={`menu-lines-list ${
                          invalidFields.pack ? 'field-error-ring' : ''
                        }`}
                      >
                        {availablePacksWithPrice.map(({ pack, price }) => {
                          const boards = activeSize
                            ? pack.unitsCount /
                              Math.max(1, activeSize.unitsPerBoard)
                            : 0;
                          const isSelected = selectedPackId === pack.id;

                          return (
                            <button
                              type="button"
                              key={pack.id}
                              className={`menu-line-btn ${
                                isSelected ? 'selected' : ''
                              }`}
                              onClick={() => handleSelectPack(pack.id)}
                            >
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '1rem' }}>
                                  {pack.label}
                                </div>
                                {activeCategory?.allowsFlavorSelection && (
                                  <div className="helper-text tabular">
                                    Elegís {boards}{' '}
                                    {boards === 1 ? 'plancha' : 'planchas'} en el
                                    siguiente paso
                                  </div>
                                )}
                              </div>
                              <strong
                                className="tabular"
                                style={{ fontSize: '1.125rem' }}
                              >
                                {formatCurrency(price)}
                              </strong>
                            </button>
                          );
                        })}
                      </div>

                      {stepError && (
                        <div className="alert alert-error" style={{ marginTop: 14 }}>
                          {stepError}
                        </div>
                      )}

                      <div className="wizard-footer">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleBack}
                        >
                          <IconChevronLeft /> Volver
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleNext}
                        >
                          Siguiente <IconChevronRight />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: FLAVORS (ONLY FOR ELEGIDOS) */}
                  {step === 'flavors' && activeCategory?.allowsFlavorSelection && (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginBottom: 6,
                        }}
                      >
                        <h1 className="wizard-step-title" style={{ margin: 0 }}>
                          Elegí tus {requiredBoards} planchas
                        </h1>
                        <span
                          className={`badge tabular ${
                            remainingBoards === 0
                              ? 'badge-success'
                              : 'badge-warning'
                          }`}
                        >
                          {remainingBoards === 0
                            ? `¡Completo! ${totalSelectedBoards} de ${requiredBoards}`
                            : `Faltan ${remainingBoards} de ${requiredBoards}`}
                        </span>
                      </div>

                      <p className="wizard-step-sub">
                        Primero elegí si los querés con base de jamón o de
                        queso, y luego completá tus {requiredBoards} planchas.
                      </p>

                      <div
                        ref={baseRef}
                        className={`field ${
                          invalidFields.base ? 'field-error-ring' : ''
                        }`}
                        style={{ marginBottom: 18 }}
                      >
                        <label>Elegí la base</label>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 10,
                          }}
                        >
                          <button
                            type="button"
                            className={`option-card ${
                              basePreference === 'jamon' ? 'selected' : ''
                            }`}
                            style={{ padding: 12, textAlign: 'center' }}
                            onClick={() => {
                              setBasePreference('jamon');
                              setStepError('');
                              setInvalidFields((prev) => ({
                                ...prev,
                                base: false,
                              }));
                            }}
                          >
                            <div style={{ fontWeight: 700 }}>Base de Jamón</div>
                          </button>
                          <button
                            type="button"
                            className={`option-card ${
                              basePreference === 'queso' ? 'selected' : ''
                            }`}
                            style={{ padding: 12, textAlign: 'center' }}
                            onClick={() => {
                              setBasePreference('queso');
                              setStepError('');
                              setInvalidFields((prev) => ({
                                ...prev,
                                base: false,
                              }));
                            }}
                          >
                            <div style={{ fontWeight: 700 }}>Base de Queso</div>
                          </button>
                        </div>
                      </div>

                      <div
                        ref={flavorsRef}
                        className={`flavor-list ${
                          invalidFields.flavors ? 'field-error-ring' : ''
                        }`}
                      >
                        {selectableFlavors.map((flavor) => {
                          const count = boardsByFlavor[flavor.id] ?? 0;

                          return (
                            <div
                              key={flavor.id}
                              className={`flavor-card ${
                                count > 0 ? 'has-qty' : ''
                              }`}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  minWidth: 0,
                                }}
                              >
                                {flavor.imageUrl && (
                                  <img
                                    src={flavor.imageUrl}
                                    alt={flavor.name}
                                    className="thumb-md"
                                  />
                                )}
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600 }}>
                                    {formatFlavorForBase(
                                      flavor.name,
                                      basePreference
                                    )}
                                  </div>
                                  <div className="helper-text tabular">
                                    1 plancha = {activeSize?.unitsPerBoard} u.
                                  </div>
                                  {remainingBoards > 0 && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      style={{ marginTop: 6, padding: '3px 8px' }}
                                      onClick={() =>
                                        fillRemainingWithFlavor(flavor.id)
                                      }
                                    >
                                      Completar restantes
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="stepper">
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  aria-label={`Quitar plancha de ${flavor.name}`}
                                  disabled={count === 0}
                                  onClick={() =>
                                    adjustFlavorBoards(flavor.id, -1)
                                  }
                                >
                                  <IconMinus />
                                </button>
                                <span className="stepper-val tabular">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  aria-label={`Sumar plancha de ${flavor.name}`}
                                  disabled={remainingBoards <= 0}
                                  onClick={() =>
                                    adjustFlavorBoards(flavor.id, 1)
                                  }
                                >
                                  <IconPlus />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {stepError && (
                        <div className="alert alert-error" style={{ marginTop: 14 }}>
                          {stepError}
                        </div>
                      )}

                      <div className="wizard-footer">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleBack}
                        >
                          <IconChevronLeft /> Volver
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleNext}
                        >
                          Siguiente <IconChevronRight />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP FINAL: CONFIRMATION / EDIT */}
                  {step === 'confirm' && (
                    <div>
                      <h1 className="wizard-step-title">Confirmá tu pedido</h1>
                      <p className="wizard-step-sub">
                        Revisá tu selección o tocá <strong>Editar</strong> si
                        querés cambiar algo.
                      </p>

                      <div className="review-list">
                        <div className="review-row">
                          <div>
                            <div className="helper-text">Variedad</div>
                            <strong>{activeCategory?.name}</strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => goToStep('variety', 'prev')}
                          >
                            Editar
                          </button>
                        </div>

                        <div className="review-row">
                          <div>
                            <div className="helper-text">Tamaño</div>
                            <strong>{activeSize?.name}</strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => goToStep('size', 'prev')}
                          >
                            Editar
                          </button>
                        </div>

                        <div className="review-row">
                          <div>
                            <div className="helper-text">Cantidad</div>
                            <strong>{activePack?.label}</strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => goToStep('pack', 'prev')}
                          >
                            Editar
                          </button>
                        </div>

                        {activeCategory?.allowsFlavorSelection && quote && (
                          <div className="review-row">
                            <div>
                              <div className="helper-text">
                                Gustos elegidos (
                                {basePreference === 'jamon'
                                  ? 'Base de Jamón'
                                  : 'Base de Queso'}
                                )
                              </div>
                              <div>
                                {quote.items.map((item, idx) => (
                                  <div key={idx} style={{ fontSize: '0.875rem' }}>
                                    <strong>{item.boardsCount}x</strong>{' '}
                                    {formatFlavorForBase(
                                      item.flavorName,
                                      basePreference
                                    )}{' '}
                                    ({item.unitsCount} u.)
                                  </div>
                                ))}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => goToStep('flavors', 'prev')}
                            >
                              Editar
                            </button>
                          </div>
                        )}
                      </div>

                      {quote && (
                        <>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontWeight: 700,
                              fontSize: '1.25rem',
                              padding: '12px 0',
                              borderTop: '1px solid var(--border-subtle)',
                              borderBottom: '1px solid var(--border-subtle)',
                              marginBottom: 16,
                            }}
                          >
                            <span>Total</span>
                            <span className="tabular">
                              {formatCurrency(quote.totalAmount)}
                            </span>
                          </div>

                          {settings &&
                            (settings.allowDeposit ||
                              settings.allowFullPayment) && (
                              <div className="field" style={{ marginBottom: 14 }}>
                                <label>Modalidad de pago</label>
                                <div
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns:
                                      settings.allowDeposit &&
                                      settings.allowFullPayment
                                        ? '1fr 1fr'
                                        : '1fr',
                                    gap: 8,
                                  }}
                                >
                                  {settings.allowDeposit && (
                                    <button
                                      type="button"
                                      className={`option-card ${
                                        paymentMode === 'deposit'
                                          ? 'selected'
                                          : ''
                                      }`}
                                      style={{ padding: 10 }}
                                      onClick={() => setPaymentMode('deposit')}
                                    >
                                      <div
                                        style={{
                                          fontWeight: 600,
                                          fontSize: '0.8125rem',
                                        }}
                                      >
                                        Seña ({quote.depositPercent}%)
                                      </div>
                                      <div
                                        className="tabular"
                                        style={{ fontSize: '0.875rem' }}
                                      >
                                        {formatCurrency(quote.depositAmount)}
                                      </div>
                                    </button>
                                  )}
                                  {settings.allowFullPayment && (
                                    <button
                                      type="button"
                                      className={`option-card ${
                                        paymentMode === 'full' ? 'selected' : ''
                                      }`}
                                      style={{ padding: 10 }}
                                      onClick={() => setPaymentMode('full')}
                                    >
                                      <div
                                        style={{
                                          fontWeight: 600,
                                          fontSize: '0.8125rem',
                                        }}
                                      >
                                        Pago total
                                      </div>
                                      <div
                                        className="tabular"
                                        style={{ fontSize: '0.875rem' }}
                                      >
                                        {formatCurrency(quote.totalAmount)}
                                      </div>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                          <form
                            onSubmit={handleSubmitOrder}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}
                          >
                            <div className="field">
                              <label htmlFor="customerName">Tu nombre</label>
                              <input
                                id="customerName"
                                className="input"
                                required
                                value={customerName}
                                onChange={(e) => setCustomerName(e.target.value)}
                                placeholder="Ej: María González"
                              />
                            </div>

                            <div className="field">
                              <label htmlFor="customerPhone">
                                Teléfono / WhatsApp
                              </label>
                              <input
                                id="customerPhone"
                                className="input"
                                required
                                value={customerPhone}
                                onChange={(e) =>
                                  setCustomerPhone(e.target.value)
                                }
                                placeholder="Ej: 11 5555-1234"
                              />
                            </div>

                            <div className="field">
                              <label htmlFor="customerEmail">
                                Correo (opcional)
                              </label>
                              <input
                                id="customerEmail"
                                type="email"
                                className="input"
                                value={customerEmail}
                                onChange={(e) =>
                                  setCustomerEmail(e.target.value)
                                }
                                placeholder="Para recibir comprobante"
                              />
                            </div>

                            <div className="field">
                              <label>Forma de entrega</label>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '1fr 1fr',
                                  gap: 8,
                                }}
                              >
                                <button
                                  type="button"
                                  className={`option-card ${
                                    deliveryType === 'pickup' ? 'selected' : ''
                                  }`}
                                  style={{ padding: 10 }}
                                  onClick={() => setDeliveryType('pickup')}
                                >
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      fontSize: '0.875rem',
                                    }}
                                  >
                                    Retirar en domicilio
                                  </div>
                                  <div className="helper-text">Sin costo</div>
                                </button>
                                <button
                                  type="button"
                                  className={`option-card ${
                                    deliveryType === 'delivery'
                                      ? 'selected'
                                      : ''
                                  }`}
                                  style={{ padding: 10 }}
                                  onClick={() => setDeliveryType('delivery')}
                                >
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      fontSize: '0.875rem',
                                    }}
                                  >
                                    Delivery
                                  </div>
                                  <div className="helper-text">
                                    A cargo del cliente
                                  </div>
                                </button>
                              </div>
                            </div>

                            {deliveryType === 'pickup' && (
                              <div className="alert alert-info">
                                <strong>Dirección para retirar:</strong>{' '}
                                {settings?.pickupAddress
                                  ? settings.pickupAddress
                                  : 'Te confirmamos la dirección exacta al finalizar el pedido.'}
                              </div>
                            )}

                            {deliveryType === 'delivery' && (
                              <>
                                <div className="alert alert-info">
                                  El costo del envío por delivery corre a cargo
                                  del cliente.
                                </div>
                                <div className="field">
                                  <label htmlFor="deliveryAddress">
                                    Dirección de entrega
                                  </label>
                                  <input
                                    id="deliveryAddress"
                                    className="input"
                                    required
                                    value={deliveryAddress}
                                    onChange={(e) =>
                                      setDeliveryAddress(e.target.value)
                                    }
                                    placeholder="Calle, altura, piso/depto"
                                  />
                                </div>
                              </>
                            )}

                            <div className="field">
                              <label htmlFor="scheduledFor">
                                Fecha y hora de{' '}
                                {deliveryType === 'pickup'
                                  ? 'retiro'
                                  : 'entrega'}
                              </label>
                              <input
                                id="scheduledFor"
                                className="input"
                                required
                                value={scheduledFor}
                                onChange={(e) =>
                                  setScheduledFor(e.target.value)
                                }
                                placeholder="Ej: Sábado 21/12 a las 18:00"
                              />
                            </div>

                            <div className="field">
                              <label htmlFor="notes">Notas (opcional)</label>
                              <textarea
                                id="notes"
                                className="textarea"
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Ej: Base de queso, sin sal..."
                              />
                            </div>

                            {submitError && (
                              <div className="alert alert-error">
                                {submitError}
                              </div>
                            )}

                            <div className="wizard-footer">
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={handleBack}
                              >
                                <IconChevronLeft /> Volver
                              </button>
                              <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={submitting || quoting}
                              >
                                {submitting
                                  ? 'Procesando...'
                                  : `Confirmar y pagar ${formatCurrency(
                                      quote.amountToPay
                                    )}`}
                              </button>
                            </div>
                          </form>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
