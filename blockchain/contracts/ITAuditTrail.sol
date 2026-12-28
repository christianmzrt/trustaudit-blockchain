// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ITAuditTrail
 * @dev Smart contract untuk menjamin integritas catatan log IT Audit Trail.
 * Mengimplementasikan pencatatan hash kriptografis yang kekal (immutable)
 * untuk kepatuhan Tata Kelola TI (IT Governance / COBIT 2019 / ISO 27001).
 */
contract ITAuditTrail {
    
    // ==========================================
    // STRUKTUR DATA
    // ==========================================

    struct AuditRecord {
        bytes32 dataHash;       // Hash SHA-256 dari data audit log di database
        uint256 timestamp;      // Timestamp saat blok dicatat di blockchain
        address recorder;       // Alamat wallet petugas TI yang mencatatkan
        bool exists;            // Penanda keberadaan rekaman
    }

    // ==========================================
    // VARIABEL STATE
    // ==========================================

    address public owner;
    uint256 public totalRecords;

    // Pemetaan auditId (ID unik sistem) -> AuditRecord
    mapping(uint256 => AuditRecord) private _records;

    // Daftar alamat wallet yang berhak mencatatkan audit log (Whitelist)
    mapping(address => bool) public authorizedRecorders;

    // ==========================================
    // EVENT
    // ==========================================

    event AuditRecorded(
        uint256 indexed auditId,
        bytes32 indexed dataHash,
        address indexed recorder,
        uint256 timestamp
    );

    event RecorderAuthorized(address indexed recorder);
    event RecorderRevoked(address indexed recorder);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    // ==========================================
    // MODIFIER
    // ==========================================

    modifier onlyOwner() {
        require(msg.sender == owner, "ITAuditTrail: Hanya pemilik contract yang diizinkan");
        _;
    }

    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedRecorders[msg.sender],
            "ITAuditTrail: Wallet Anda tidak memiliki izin mencatat audit"
        );
        _;
    }

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    constructor() {
        owner = msg.sender;
        authorizedRecorders[msg.sender] = true;
        emit OwnershipTransferred(address(0), msg.sender);
        emit RecorderAuthorized(msg.sender);
    }

    // ==========================================
    // FUNGSI UTAMA (CORE TRANSACTIONS)
    // ==========================================

    /**
     * @notice Mencatatkan bukti hash audit log baru ke dalam blockchain.
     * @dev Sekali dicatatkan, data hash tidak dapat diubah atau ditimpa (Immutability).
     * @param _auditId ID unik dari rekaman audit di database operasional.
     * @param _dataHash Hash SHA-256 (32 bytes) dari seluruh atribut log audit.
     */
    function recordAudit(uint256 _auditId, bytes32 _dataHash) external onlyAuthorized {
        require(_auditId > 0, "ITAuditTrail: auditId harus lebih besar dari 0");
        require(_dataHash != bytes32(0), "ITAuditTrail: dataHash tidak boleh kosong");
        require(!_records[_auditId].exists, "ITAuditTrail: Rekaman dengan auditId ini sudah pernah dicatat");

        _records[_auditId] = AuditRecord({
            dataHash: _dataHash,
            timestamp: block.timestamp,
            recorder: msg.sender,
            exists: true
        });

        totalRecords++;

        emit AuditRecorded(_auditId, _dataHash, msg.sender, block.timestamp);
    }

    /**
     * @notice Memverifikasi integritas data audit log terhadap catatan blockchain.
     * @dev Fungsi view (read-only), tidak membutuhkan gas fee.
     * @param _auditId ID unik yang ingin diverifikasi.
     * @param _dataHash Hash SHA-256 dari data terkini di database.
     * @return isValid Bernilai true jika hash identik (data asli/belum dimanipulasi).
     * @return onChainHash Hash asli yang tersimpan di blockchain.
     * @return recordTimestamp Waktu saat transaksi dicatatkan ke blockchain.
     * @return recorder Alamat wallet yang mencatatkan log tersebut.
     */
    function verifyAudit(uint256 _auditId, bytes32 _dataHash) 
        external 
        view 
        returns (
            bool isValid,
            bytes32 onChainHash,
            uint256 recordTimestamp,
            address recorder
        ) 
    {
        require(_records[_auditId].exists, "ITAuditTrail: Rekaman audit tidak ditemukan di blockchain");

        AuditRecord memory rec = _records[_auditId];
        isValid = (rec.dataHash == _dataHash);

        return (isValid, rec.dataHash, rec.timestamp, rec.recorder);
    }

    /**
     * @notice Mengambil detail rekaman audit berdasarkan auditId.
     * @param _auditId ID unik rekaman audit.
     */
    function getAuditRecord(uint256 _auditId)
        external
        view
        returns (
            bytes32 dataHash,
            uint256 timestamp,
            address recorder,
            bool exists
        )
    {
        AuditRecord memory rec = _records[_auditId];
        return (rec.dataHash, rec.timestamp, rec.recorder, rec.exists);
    }

    // ==========================================
    // TATA KELOLA AKSES (ACCESS MANAGEMENT)
    // ==========================================

    /**
     * @notice Memberikan izin pencatatan audit kepada staf IT tertentu (Wallet address).
     * @param _recorder Alamat wallet staf yang diberi wewenang.
     */
    function authorizeRecorder(address _recorder) external onlyOwner {
        require(_recorder != address(0), "ITAuditTrail: Alamat wallet tidak valid");
        require(!authorizedRecorders[_recorder], "ITAuditTrail: Alamat wallet sudah terotorisasi");

        authorizedRecorders[_recorder] = true;
        emit RecorderAuthorized(_recorder);
    }

    /**
     * @notice Mencabut izin pencatatan audit dari alamat wallet tertentu.
     * @param _recorder Alamat wallet staf yang dicabut izinnya.
     */
    function revokeRecorder(address _recorder) external onlyOwner {
        require(_recorder != owner, "ITAuditTrail: Izin pemilik contract tidak dapat dicabut");
        require(authorizedRecorders[_recorder], "ITAuditTrail: Alamat wallet tidak terdaftar");

        authorizedRecorders[_recorder] = false;
        emit RecorderRevoked(_recorder);
    }

    /**
     * @notice Memindahkan kepemilikan smart contract ke admin/institusi baru.
     * @param _newOwner Alamat wallet pemilik baru.
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "ITAuditTrail: Pemilik baru tidak boleh alamat 0");
        emit OwnershipTransferred(owner, _newOwner);
        owner = _newOwner;
    }
}
