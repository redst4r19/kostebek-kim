/* Köstebek Kim? — Taşıma Katmanı (Transport Layer)
 * Bugün: LocalPassAndPlayTransport (tek cihazda elden ele)
 * Gelecek: OnlineRoomTransport (Firebase / Supabase / WebSocket oda sistemi için hazır arayüz)
 */
(function (global) {
  class BaseTransport {
    constructor(mode) {
      this.mode = mode;
      this.listeners = new Set();
    }
    onStateChange(cb) {
      this.listeners.add(cb);
      return () => this.listeners.delete(cb);
    }
    emit(snapshot) {
      this.listeners.forEach((cb) => cb(snapshot));
    }
    async createRoom(/* config */) {
      throw new Error('Not implemented');
    }
    async joinRoom(/* roomCode, playerName */) {
      throw new Error('Not implemented');
    }
    async dispatchAction(/* action */) {
      throw new Error('Not implemented');
    }
    async leaveRoom() {}
  }

  class LocalPassAndPlayTransport extends BaseTransport {
    constructor() {
      super('local');
      this.state = null;
    }
    async createRoom(config) {
      this.state = { roomCode: 'YEREL', players: config.players, hostId: 'local-host' };
      this.emit(this.state);
      return this.state;
    }
    async dispatchAction(action) {
      this.emit({ type: 'action', action });
    }
  }

  /**
   * Online çok oyunculu mod ekleneceğinde bu sınıf doldurulacaktır.
   * Önerilen sağlayıcılar: Firebase Realtime Database, Supabase Realtime veya PartyKit/WebSocket.
   * Güvenlik notu: Gizli kelimeler istemciye toplu gönderilmemeli; her oyuncu sadece kendi
   * role/word bilgisini oda sunucusundan (veya Security Rules ile korunan düğümden) almalıdır.
   */
  class OnlineRoomTransport extends BaseTransport {
    constructor(options) {
      super('online');
      this.options = options || {};
      this.isAvailable = false;
    }
    async createRoom() {
      return {
        ok: false,
        reason: 'Online oda altyapısı yakında eklenecek. (Arayüz hazır.)'
      };
    }
    async joinRoom() {
      return {
        ok: false,
        reason: 'Online oda altyapısı yakında eklenecek. (Arayüz hazır.)'
      };
    }
  }

  function createTransport(mode, options) {
    if (mode === 'online') return new OnlineRoomTransport(options);
    return new LocalPassAndPlayTransport();
  }

  global.KOSTEBEK_TRANSPORT = {
    BaseTransport,
    LocalPassAndPlayTransport,
    OnlineRoomTransport,
    createTransport
  };
})(window);
