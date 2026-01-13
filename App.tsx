
import React, { useState, useEffect, useRef } from 'react';
import { ShoppingItem, Category, MarketType, ShoppingList, ChatMessage } from './types';
import { sendMessageToAI } from './services/geminiService';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  ShoppingCart, 
  X,
  Search,
  PlusCircle,
  Tag,
  Share2,
  MessageCircle,
  Send,
  Eraser,
  Copy,
  Check
} from 'lucide-react';

const App: React.FC = () => {
  const [lists, setLists] = useState<ShoppingList[]>(() => {
    const saved = localStorage.getItem('smartshop_multilists');
    if (saved) return JSON.parse(saved);
    return [{ id: 'default', name: 'MI MERCADO', items: [] }];
  });
  
  const [activeListId, setActiveListId] = useState<string>(() => {
    const saved = localStorage.getItem('smartshop_multilists');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.length > 0 ? parsed[0].id : 'default';
    }
    return 'default';
  });

  const [inputValue, setInputValue] = useState('');
  const [quantityValue, setQuantityValue] = useState('1');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'ai'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Edit state
  const [editingState, setEditingState] = useState<{ id: string, field: 'name' | 'quantity', value: string } | null>(null);

  // Modals state
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [newListName, setNewListName] = useState('');
  
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chatCopiedId, setChatCopiedId] = useState<number | null>(null);
  
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const savedChat = localStorage.getItem('smartshop_chat');
    if (savedChat) return JSON.parse(savedChat);
    return [{ role: 'model', text: '¡Hola! Soy MercAIdo. 🛒\n\nPuedo ayudarte a organizar tus compras. ¿Qué necesitas añadir hoy?' }];
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('smartshop_multilists', JSON.stringify(lists));
  }, [lists]);

  useEffect(() => {
    localStorage.setItem('smartshop_chat', JSON.stringify(chatMessages));
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const activeList = lists.find(l => l.id === activeListId) || lists[0];

  const createList = (name: string, initialItems: any[] = []) => {
    const newList: ShoppingList = {
      id: Math.random().toString(36).substr(2, 9),
      name: name.toUpperCase(),
      items: initialItems.map(item => ({
        id: Math.random().toString(36).substr(2, 9),
        name: item.name.toUpperCase(),
        quantity: item.quantity,
        category: item.category || Category.Other,
        marketType: MarketType.Grano,
        completed: false,
        createdAt: Date.now()
      }))
    };
    setLists(prev => [...prev, newList]);
    setActiveListId(newList.id);
    return newList.id;
  };

  const handleCreateListManual = () => {
    if (!newListName.trim()) return;
    createList(newListName);
    setNewListName('');
    setShowNewListModal(false);
  };

  const deleteList = (id: string) => {
    if (lists.length <= 1) return;
    const newLists = lists.filter(l => l.id !== id);
    setLists(newLists);
    if (activeListId === id) setActiveListId(newLists[0].id);
  };

  const addItemToList = (targetListId: string, name: string, quantity: string = '1', category: string = Category.Other) => {
    const newItem: ShoppingItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: name.toUpperCase(),
      quantity,
      category,
      marketType: MarketType.Grano,
      completed: false,
      createdAt: Date.now()
    };
    
    setLists(prev => prev.map(list => 
      list.id === targetListId ? { ...list, items: [newItem, ...list.items] } : list
    ));
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !activeListId) return;
    addItemToList(activeListId, inputValue, quantityValue || '1', Category.Other);
    setInputValue('');
    setQuantityValue('1');
  };

  const startEditing = (item: ShoppingItem, field: 'name' | 'quantity') => {
    setEditingState({ id: item.id, field, value: field === 'name' ? item.name : item.quantity });
  };

  const saveEdit = () => {
    if (!editingState) return;
    const { id, field, value } = editingState;
    
    setLists(prev => prev.map(list => ({
      ...list,
      items: list.items.map(item => {
        if (item.id === id) {
          return {
            ...item,
            [field]: field === 'name' ? value.toUpperCase() : value
          };
        }
        return item;
      })
    })));
    setEditingState(null);
  };

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') setEditingState(null);
  };

  const handleChatSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue;
    setInputValue('');
    setChatMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const response = await sendMessageToAI(userText, chatMessages);
      
      setChatMessages(prev => [...prev, { 
        role: 'model', 
        text: response.explanation,
        items: response.items,
        listName: response.listName
      }]);

    } catch (error) {
      setChatMessages(prev => [...prev, { role: 'model', text: 'Lo siento, tuve un problema. Inténtalo de nuevo.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRecipeToList = (items: any[], listName?: string) => {
    if (!items || items.length === 0) return;
    
    const finalName = (listName || 'RECETA SUGERIDA').toUpperCase();
    createList(finalName, items);
    setActiveTab('list');
  };

  const formatRecipeForSharing = (msg: ChatMessage) => {
    let text = msg.listName ? `👨‍🍳 *RECETA: ${msg.listName.toUpperCase()}*\n\n` : `📝 *INSTRUCCIONES DE MERCAIDO*\n\n`;
    
    if (msg.items && msg.items.length > 0) {
      text += `🛒 *INGREDIENTES:*\n`;
      msg.items.forEach(item => {
        text += `• ${item.quantity} ${item.name}\n`;
      });
      text += `\n`;
    }

    text += `🔥 *PREPARACIÓN:*\n${msg.text}`;
    return text;
  };

  const shareRecipeToWhatsApp = (msg: ChatMessage) => {
    const text = formatRecipeForSharing(msg);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const copyRecipeToClipboard = (msg: ChatMessage, index: number) => {
    const text = formatRecipeForSharing(msg);
    navigator.clipboard.writeText(text);
    setChatCopiedId(index);
    setTimeout(() => setChatCopiedId(null), 2000);
  };

  const toggleComplete = (id: string) => {
    setLists(prev => prev.map(list => ({
      ...list,
      items: list.items.map(item => item.id === id ? { ...item, completed: !item.completed } : item)
    })));
  };

  const deleteItem = (id: string) => {
    setLists(prev => prev.map(list => ({
      ...list,
      items: list.items.filter(item => item.id !== id)
    })));
  };

  const formatListForSharing = () => {
    if (!activeList) return '';
    let text = `🛒 *LISTA: ${activeList.name.toUpperCase()}*\n\n`;
    activeList.items.forEach(item => {
      const icon = item.completed ? '✅' : '•';
      text += `${icon} ${item.quantity} ${item.name.toUpperCase()}\n`;
    });
    return text;
  };

  const shareViaWhatsApp = () => {
    const text = formatListForSharing();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    setShowShareMenu(false);
  };

  const copyToClipboard = () => {
    const text = formatListForSharing();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setShowShareMenu(false);
    }, 2000);
  };

  const clearCompleted = () => {
    setLists(prev => prev.map(list => 
      list.id === activeListId ? { ...list, items: list.items.filter(item => !item.completed) } : list
    ));
  };

  const clearChat = () => {
    if (confirm('¿Quieres limpiar el chat?')) {
      setChatMessages([{ role: 'model', text: 'Chat limpiado. ¿En qué más puedo ayudarte? 🛒' }]);
    }
  };

  const filteredItems = (activeList?.items || []).filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedItems = filteredItems.reduce((acc, item) => {
    const key = item.category || Category.Other;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {} as Record<string, ShoppingItem[]>);

  return (
    <div className="h-screen bg-slate-50 text-slate-900 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-4 shrink-0 shadow-sm z-50">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-500 p-2 rounded-xl shadow-lg">
              <ShoppingCart className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight">MercAIdo</h1>
          </div>
          <div className="flex gap-1 items-center">
            {activeTab === 'list' && (
              <button 
                onClick={() => {
                  if (activeList.items.length === 0) return;
                  setShowShareMenu(!showShareMenu);
                }}
                disabled={activeList.items.length === 0}
                className={`p-2 rounded-full transition-all ${showShareMenu ? 'bg-emerald-100 text-emerald-600' : 'text-slate-400 disabled:opacity-20'}`}
              >
                <Share2 size={20} />
              </button>
            )}
            {activeTab === 'ai' && (
              <button onClick={clearChat} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                <Eraser size={20} />
              </button>
            )}
            <button onClick={() => setShowNewListModal(true)} className="p-2 text-slate-400 hover:text-emerald-600 transition-colors">
              <PlusCircle size={22} />
            </button>
          </div>
        </div>

        {/* Share Menu */}
        {showShareMenu && activeTab === 'list' && (
          <div className="max-w-2xl mx-auto mt-3 p-2 bg-white border border-slate-200 rounded-2xl shadow-xl flex gap-2 animate-in fade-in slide-in-from-top-1">
            <button onClick={shareViaWhatsApp} className="flex-1 py-3 bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 active:scale-95 transition-all">
              <MessageCircle size={16} /> WhatsApp
            </button>
            <button onClick={copyToClipboard} className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all active:scale-95 ${copied ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {copied ? '¡Copiado!' : 'Copiar'}
            </button>
          </div>
        )}

        {/* List Tabs */}
        <div className="max-w-2xl mx-auto mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {lists.map(list => (
            <button
              key={list.id}
              onClick={() => setActiveListId(list.id)}
              className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black border transition-all ${activeListId === list.id ? 'bg-emerald-100 border-emerald-200 text-emerald-700 shadow-sm' : 'bg-white border-slate-200 text-slate-400'}`}
            >
              {list.name}
              {lists.length > 1 && activeListId === list.id && (
                <X size={12} className="opacity-50 hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); deleteList(list.id); }} />
              )}
            </button>
          ))}
        </div>
      </header>

      {/* Tabs Switcher */}
      <nav className="max-w-2xl w-full mx-auto px-4 mt-4 shrink-0">
        <div className="flex gap-2 p-1.5 bg-slate-200/40 rounded-2xl border border-white">
          <button onClick={() => setActiveTab('list')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'list' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-500'}`}>
            MERCADO
          </button>
          <button onClick={() => setActiveTab('ai')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'ai' ? 'bg-white shadow-sm text-purple-600' : 'text-slate-500'}`}>
            CHAT IA
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        <div className="max-w-2xl mx-auto h-full flex flex-col px-4 py-4 overflow-hidden">
          
          {activeTab === 'list' ? (
            <div className="flex flex-col h-full space-y-4">
              {/* Add Form */}
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm shrink-0">
                <form onSubmit={handleManualAdd} className="flex gap-2">
                  <input type="number" min="1" value={quantityValue} onChange={(e) => setQuantityValue(e.target.value)} className="w-14 bg-slate-50 border-none rounded-xl py-2 text-center text-sm font-bold outline-none focus:ring-1 focus:ring-emerald-500" />
                  <div className="relative flex-1">
                    <input type="text" placeholder="Añadir producto..." value={inputValue} onChange={(e) => setInputValue(e.target.value.toUpperCase())} className="w-full bg-slate-50 border-none rounded-xl py-2 px-4 pr-10 outline-none font-bold text-sm focus:ring-1 focus:ring-emerald-500" />
                    <button type="submit" className="absolute right-1 top-1/2 -translate-y-1/2 bg-emerald-500 text-white p-2 rounded-lg hover:bg-emerald-600 transition-colors active:scale-90"><Plus size={16} /></button>
                  </div>
                </form>
              </div>

              {/* Search */}
              <div className="relative shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input type="text" placeholder="Filtrar productos..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-white/50 border border-slate-200 rounded-xl py-2 pl-9 pr-10 text-xs outline-none focus:bg-white transition-all" />
              </div>

              {/* List Items */}
              <div className="flex-1 overflow-y-auto space-y-6 pb-24 custom-scrollbar">
                {(!activeList?.items || activeList.items.length === 0) ? (
                  <div className="text-center py-20 bg-white/30 border border-dashed border-slate-200 rounded-3xl">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ShoppingCart className="text-slate-300" size={32} />
                    </div>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Tu mercado está vacío</p>
                  </div>
                ) : (
                  (Object.entries(groupedItems) as [string, ShoppingItem[]][]).sort().map(([category, items]) => (
                    <div key={category} className="space-y-2">
                      <h2 className="text-[9px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 px-1"><Tag size={10}/> {category}</h2>
                      {items.map((item) => (
                        <div key={item.id} className={`flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm transition-all ${item.completed ? 'opacity-50 scale-[0.98]' : 'hover:border-emerald-100 hover:shadow-md'}`}>
                          <button onClick={() => toggleComplete(item.id)} className="shrink-0">{item.completed ? <CheckCircle2 className="text-emerald-500" size={22} /> : <Circle className="text-slate-200 hover:text-emerald-200 transition-colors" size={22} />}</button>
                          
                          <div className="flex-1 flex items-center min-w-0">
                            {/* Quantity Editable */}
                            {editingState?.id === item.id && editingState.field === 'quantity' ? (
                              <input 
                                autoFocus
                                type="text"
                                className="w-14 bg-slate-50 border border-emerald-500 rounded-lg py-0.5 text-center text-sm font-black text-emerald-700 outline-none mr-2"
                                value={editingState.value}
                                onChange={(e) => setEditingState({...editingState, value: e.target.value})}
                                onBlur={saveEdit}
                                onKeyDown={handleEditKeyDown}
                              />
                            ) : (
                              <span 
                                onClick={() => startEditing(item, 'quantity')}
                                className={`mr-2 font-black cursor-pointer px-1 rounded hover:bg-emerald-50 ${item.completed ? 'text-slate-400' : 'text-emerald-600'}`}
                              >
                                {item.quantity}
                              </span>
                            )}

                            {/* Name Editable */}
                            {editingState?.id === item.id && editingState.field === 'name' ? (
                              <input 
                                autoFocus
                                type="text"
                                className="flex-1 bg-slate-50 border border-emerald-500 rounded-lg py-0.5 px-2 text-sm font-bold text-slate-800 outline-none uppercase"
                                value={editingState.value}
                                onChange={(e) => setEditingState({...editingState, value: e.target.value})}
                                onBlur={saveEdit}
                                onKeyDown={handleEditKeyDown}
                              />
                            ) : (
                              <p 
                                onClick={() => startEditing(item, 'name')}
                                className={`flex-1 font-bold text-sm uppercase truncate cursor-pointer px-1 rounded hover:bg-slate-50 ${item.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}
                              >
                                {item.name}
                              </p>
                            )}
                          </div>

                          <button onClick={() => deleteItem(item.id)} className="text-slate-200 hover:text-rose-400 transition-colors p-1"><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>
              
              {/* Actions */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 p-1.5 bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200 shadow-xl z-10">
                <button onClick={clearCompleted} className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-[9px] font-black text-slate-500 hover:text-slate-800 hover:bg-white transition-all uppercase tracking-widest">
                  <Eraser size={14} className="mr-1.5" /> Limpiar Comprados
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full overflow-hidden">
              <div className="flex-1 overflow-y-auto space-y-4 mb-4 custom-scrollbar">
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                    <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm shadow-sm ${msg.role === 'user' ? 'bg-purple-600 text-white rounded-br-none' : 'bg-white border border-slate-100 text-slate-700 rounded-bl-none'}`}>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      
                      {/* Recipe Share/Copy Actions (only for model responses) */}
                      {msg.role === 'model' && (
                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Acciones de Receta</span>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => shareRecipeToWhatsApp(msg)}
                              className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors"
                              title="Compartir preparación"
                            >
                              <MessageCircle size={14} />
                            </button>
                            <button 
                              onClick={() => copyRecipeToClipboard(msg, i)}
                              className={`p-1.5 rounded-lg transition-all flex items-center gap-1.5 ${chatCopiedId === i ? 'bg-slate-800 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                            >
                              {chatCopiedId === i ? <Check size={14} /> : <Copy size={14} />}
                              {chatCopiedId === i && <span className="text-[9px] font-bold">¡Copiado!</span>}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Ingredients Suggestion Block */}
                      {msg.items && msg.items.length > 0 && (
                        <div className="mt-4 space-y-3 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                          <div className="flex flex-wrap gap-1.5">
                            {msg.items.map((item, idx) => (
                              <span key={idx} className="bg-emerald-500/10 text-[9px] font-black text-emerald-600 px-2 py-0.5 rounded-full border border-emerald-500/20 uppercase tracking-tight">
                                {item.quantity} {item.name}
                              </span>
                            ))}
                          </div>
                          <button 
                            onClick={() => handleAddRecipeToList(msg.items || [], msg.listName)}
                            className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-md shadow-purple-100"
                          >
                            <PlusCircle size={14} /> Añadir a Receta
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex items-center gap-2 px-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-purple-300 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-75"></span>
                      <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce delay-150"></span>
                    </div>
                    <div className="text-[10px] font-black text-slate-300 uppercase tracking-widest">MercAIdo pensando...</div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-lg">
                <form onSubmit={handleChatSend} className="flex gap-2">
                  <input type="text" placeholder="¿Qué necesitas cocinar hoy?" value={inputValue} onChange={(e) => setInputValue(e.target.value)} className="flex-1 bg-slate-50 border-none rounded-xl py-3 px-4 text-sm outline-none focus:ring-1 focus:ring-purple-500 transition-all" />
                  <button type="submit" disabled={!inputValue.trim() || isLoading} className="bg-purple-600 text-white p-3 rounded-xl disabled:opacity-30 transition-all active:scale-90 shadow-md shadow-purple-100"><Send size={18} /></button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal: Nueva Lista Vacía */}
      {showNewListModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl p-7 shadow-2xl animate-in zoom-in-95">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center mb-6">
                <PlusCircle size={28} />
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tight">Crear nueva lista</h2>
            <input autoFocus placeholder="EJ: ASADO FAMILIAR..." value={newListName} onChange={(e) => setNewListName(e.target.value.toUpperCase())} className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500 mb-6 transition-all" onKeyDown={(e) => e.key === 'Enter' && handleCreateListManual()} />
            <div className="flex gap-3">
              <button onClick={() => setShowNewListModal(false)} className="flex-1 text-[10px] font-black text-slate-400 hover:text-slate-600 uppercase tracking-widest transition-colors">Cancelar</button>
              <button onClick={handleCreateListManual} disabled={!newListName.trim()} className="flex-1 bg-emerald-500 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 shadow-lg shadow-emerald-100 active:scale-95 transition-all">Crear Lista</button>
            </div>
          </div>
        </div>
      )}
      
      <footer className="shrink-0 text-center py-3 bg-white border-t border-slate-100">
          <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] flex items-center justify-center gap-1">
            MercAIdo <span className="text-slate-200">&bull;</span> Inteligencia para tu Hogar
          </p>
      </footer>
    </div>
  );
};

export default App;
