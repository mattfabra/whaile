
// Código dos smart contracts em Solidity para seguro P2P
// Exportado como strings para facilitar a visualização e compilação posterior

export const P2PInsurancePoolContract = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@chainlink/contracts/src/v0.8/interfaces/AggregatorV3Interface.sol";

/**
 * @title P2PInsurancePool
 * @dev Um contrato para gerenciar um pool de liquidez para seguro P2P
 */
contract P2PInsurancePool is AccessControl, ReentrancyGuard {
    using SafeMath for uint256;

    bytes32 public constant VALIDATOR_ROLE = keccak256("VALIDATOR_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    // Informações do pool
    string public name;
    uint256 public totalPoolValue;
    uint256 public activeContributors;
    uint256 public claimsPaid;
    uint256 public averageAPY;
    uint256 public minimumReserveRatio; // Em porcentagem (ex: 50 = 50%)
    bool public paused;
    
    // Token utilizado para o pool
    IERC20 public token;
    
    // Estrutura para contribuintes
    struct Contributor {
        uint256 amount;
        uint256 joinDate;
        uint256 lastRewardClaim;
        uint256 poolShare; // Em pontos de porcentagem (10000 = 100%)
    }
    
    // Estrutura para apólices
    struct Policy {
        address owner;
        uint256 coverageAmount;
        uint256 premium;
        uint256 startDate;
        uint256 endDate;
        bool active;
        string riskType;
    }
    
    // Estrutura para sinistros
    struct Claim {
        address claimant;
        string policyId;
        uint256 amount;
        string reason;
        string evidence;
        ClaimStatus status;
        uint256 createdAt;
        uint256 updatedAt;
        string paymentTxHash;
        mapping(address => bool) votes;
        uint256 approvalVotes;
        uint256 rejectionVotes;
    }
    
    enum ClaimStatus { Pending, Voting, Approved, Rejected, Paid }
    
    // Mapeamentos
    mapping(address => Contributor) public contributors;
    mapping(string => Policy) public policies;
    mapping(string => Claim) public claims;
    mapping(address => string[]) public userPolicies;
    
    // Arrays para iterar
    address[] public contributorList;
    string[] public policyList;
    string[] public claimList;
    
    // Eventos
    event ContributionAdded(address indexed contributor, uint256 amount);
    event ContributionWithdrawn(address indexed contributor, uint256 amount);
    event PolicyCreated(string policyId, address indexed owner, uint256 coverageAmount);
    event ClaimCreated(string claimId, address indexed claimant, uint256 amount);
    event ClaimVoted(string claimId, address indexed validator, bool vote);
    event ClaimStatusChanged(string claimId, ClaimStatus status);
    event ClaimPaid(string claimId, address indexed claimant, uint256 amount);
    
    /**
     * @dev Construtor que configura o contrato
     * @param _name Nome do pool
     * @param _token Endereço do token ERC20 a ser usado
     * @param _minimumReserveRatio Razão mínima de reserva em porcentagem
     */
    constructor(
        string memory _name,
        address _token,
        uint256 _minimumReserveRatio
    ) {
        name = _name;
        token = IERC20(_token);
        minimumReserveRatio = _minimumReserveRatio;
        totalPoolValue = 0;
        activeContributors = 0;
        claimsPaid = 0;
        averageAPY = 850; // 8.5% por padrão (em centésimos de porcentagem)
        paused = false;
        
        _setupRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _setupRole(ADMIN_ROLE, msg.sender);
    }
    
    /**
     * @dev Adiciona um validador
     * @param validator Endereço do validador
     */
    function addValidator(address validator) external onlyRole(ADMIN_ROLE) {
        grantRole(VALIDATOR_ROLE, validator);
    }
    
    /**
     * @dev Remove um validador
     * @param validator Endereço do validador
     */
    function removeValidator(address validator) external onlyRole(ADMIN_ROLE) {
        revokeRole(VALIDATOR_ROLE, validator);
    }
    
    /**
     * @dev Pausa o contrato (nenhuma ação pode ser realizada)
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        paused = true;
    }
    
    /**
     * @dev Despausa o contrato
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        paused = false;
    }
    
    /**
     * @dev Verifica se o pool tem liquidez suficiente
     * @param amount Valor a ser checado
     * @return bool se o pool tem liquidez suficiente
     */
    function hasEnoughLiquidity(uint256 amount) public view returns (bool) {
        // Se o pool está vazio, não há liquidez
        if (totalPoolValue == 0) return false;
        
        // Se após o pagamento, a reserva ficar abaixo do mínimo, retorna falso
        uint256 remainingPool = totalPoolValue.sub(amount);
        uint256 minimumReserve = totalPoolValue.mul(minimumReserveRatio).div(100);
        
        return remainingPool >= minimumReserve;
    }
    
    /**
     * @dev Adiciona contribuição ao pool
     * @param amount Valor a ser contribuído
     */
    function contribute(uint256 amount) external nonReentrant {
        require(!paused, "Pool is paused");
        require(amount > 0, "Amount must be greater than zero");
        
        // Transferir tokens para o contrato
        require(token.transferFrom(msg.sender, address(this), amount), "Token transfer failed");
        
        // Atualizar dados do contribuinte
        if (contributors[msg.sender].amount == 0) {
            activeContributors = activeContributors.add(1);
            contributorList.push(msg.sender);
            contributors[msg.sender] = Contributor({
                amount: amount,
                joinDate: block.timestamp,
                lastRewardClaim: block.timestamp,
                poolShare: 0 // Será atualizado abaixo
            });
        } else {
            contributors[msg.sender].amount = contributors[msg.sender].amount.add(amount);
        }
        
        // Atualizar o pool total
        totalPoolValue = totalPoolValue.add(amount);
        
        // Recalcular as ações do pool para todos os contribuintes
        _recalculatePoolShares();
        
        emit ContributionAdded(msg.sender, amount);
    }
    
    /**
     * @dev Retira contribuição do pool
     * @param amount Valor a ser retirado
     */
    function withdraw(uint256 amount) external nonReentrant {
        require(!paused, "Pool is paused");
        require(amount > 0, "Amount must be greater than zero");
        require(contributors[msg.sender].amount >= amount, "Insufficient balance");
        
        // Verificar se o pool tem liquidez para permitir o saque
        require(hasEnoughLiquidity(amount), "Insufficient pool liquidity");
        
        // Atualizar dados do contribuinte
        contributors[msg.sender].amount = contributors[msg.sender].amount.sub(amount);
        
        // Se o contribuinte sacar tudo, atualizar contador
        if (contributors[msg.sender].amount == 0) {
            activeContributors = activeContributors.sub(1);
            // Remover da lista (isso é ineficiente para arrays grandes, mas é um exemplo)
            for (uint256 i = 0; i < contributorList.length; i++) {
                if (contributorList[i] == msg.sender) {
                    contributorList[i] = contributorList[contributorList.length - 1];
                    contributorList.pop();
                    break;
                }
            }
        }
        
        // Atualizar o pool total
        totalPoolValue = totalPoolValue.sub(amount);
        
        // Transferir tokens para o usuário
        require(token.transfer(msg.sender, amount), "Token transfer failed");
        
        // Recalcular as ações do pool para todos os contribuintes
        _recalculatePoolShares();
        
        emit ContributionWithdrawn(msg.sender, amount);
    }
    
    /**
     * @dev Cria uma nova apólice de seguro
     * @param policyId ID único da apólice
     * @param coverageAmount Valor da cobertura
     * @param premium Valor do prêmio
     * @param duration Duração em segundos
     * @param riskType Tipo de risco coberto
     */
    function createPolicy(
        string memory policyId,
        uint256 coverageAmount,
        uint256 premium,
        uint256 duration,
        string memory riskType
    ) external nonReentrant {
        require(!paused, "Pool is paused");
        require(coverageAmount > 0, "Coverage amount must be greater than zero");
        require(premium > 0, "Premium must be greater than zero");
        
        // Transferir o prêmio para o contrato
        require(token.transferFrom(msg.sender, address(this), premium), "Premium payment failed");
        
        // Criar a apólice
        policies[policyId] = Policy({
            owner: msg.sender,
            coverageAmount: coverageAmount,
            premium: premium,
            startDate: block.timestamp,
            endDate: block.timestamp + duration,
            active: true,
            riskType: riskType
        });
        
        // Adicionar na lista de apólices
        policyList.push(policyId);
        userPolicies[msg.sender].push(policyId);
        
        // Atualizar o pool total (o prêmio é adicionado ao pool)
        totalPoolValue = totalPoolValue.add(premium);
        
        emit PolicyCreated(policyId, msg.sender, coverageAmount);
    }
    
    /**
     * @dev Cria um novo sinistro
     * @param claimId ID único do sinistro
     * @param policyId ID da apólice
     * @param amount Valor solicitado
     * @param reason Motivo do sinistro
     * @param evidence Evidência (hash IPFS ou string de prova)
     */
    function createClaim(
        string memory claimId,
        string memory policyId,
        uint256 amount,
        string memory reason,
        string memory evidence
    ) external nonReentrant {
        require(!paused, "Pool is paused");
        
        // Verificar se a apólice existe e está ativa
        Policy storage policy = policies[policyId];
        require(policy.owner == msg.sender, "Not the policy owner");
        require(policy.active, "Policy not active");
        require(block.timestamp < policy.endDate, "Policy expired");
        require(amount <= policy.coverageAmount, "Amount exceeds coverage");
        
        // Criar o sinistro
        Claim storage newClaim = claims[claimId];
        newClaim.claimant = msg.sender;
        newClaim.policyId = policyId;
        newClaim.amount = amount;
        newClaim.reason = reason;
        newClaim.evidence = evidence;
        newClaim.status = ClaimStatus.Pending;
        newClaim.createdAt = block.timestamp;
        newClaim.updatedAt = block.timestamp;
        
        // Adicionar na lista de sinistros
        claimList.push(claimId);
        
        emit ClaimCreated(claimId, msg.sender, amount);
    }
    
    /**
     * @dev Inicia a votação de um sinistro
     * @param claimId ID do sinistro
     */
    function startClaimVoting(string memory claimId) external onlyRole(ADMIN_ROLE) {
        Claim storage claim = claims[claimId];
        require(claim.claimant != address(0), "Claim does not exist");
        require(claim.status == ClaimStatus.Pending, "Claim not in pending status");
        
        claim.status = ClaimStatus.Voting;
        claim.updatedAt = block.timestamp;
        
        emit ClaimStatusChanged(claimId, ClaimStatus.Voting);
    }
    
    /**
     * @dev Vota em um sinistro
     * @param claimId ID do sinistro
     * @param approve true para aprovar, false para rejeitar
     */
    function voteClaim(string memory claimId, bool approve) external onlyRole(VALIDATOR_ROLE) {
        Claim storage claim = claims[claimId];
        require(claim.claimant != address(0), "Claim does not exist");
        require(claim.status == ClaimStatus.Voting, "Claim not in voting status");
        require(!claim.votes[msg.sender], "Already voted");
        
        claim.votes[msg.sender] = true;
        
        if (approve) {
            claim.approvalVotes = claim.approvalVotes.add(1);
        } else {
            claim.rejectionVotes = claim.rejectionVotes.add(1);
        }
        
        emit ClaimVoted(claimId, msg.sender, approve);
        
        // Verificar se a votação terminou (maioria simples)
        uint256 totalValidators = getRoleMemberCount(VALIDATOR_ROLE);
        
        if (claim.approvalVotes > totalValidators.div(2)) {
            _approveClaim(claimId);
        } else if (claim.rejectionVotes > totalValidators.div(2)) {
            _rejectClaim(claimId);
        }
    }
    
    /**
     * @dev Aprova um sinistro (função interna)
     * @param claimId ID do sinistro
     */
    function _approveClaim(string memory claimId) internal {
        Claim storage claim = claims[claimId];
        claim.status = ClaimStatus.Approved;
        claim.updatedAt = block.timestamp;
        
        emit ClaimStatusChanged(claimId, ClaimStatus.Approved);
    }
    
    /**
     * @dev Rejeita um sinistro (função interna)
     * @param claimId ID do sinistro
     */
    function _rejectClaim(string memory claimId) internal {
        Claim storage claim = claims[claimId];
        claim.status = ClaimStatus.Rejected;
        claim.updatedAt = block.timestamp;
        
        emit ClaimStatusChanged(claimId, ClaimStatus.Rejected);
    }
    
    /**
     * @dev Executa o pagamento de um sinistro aprovado
     * @param claimId ID do sinistro
     * @param txHash Hash da transação (opcional)
     */
    function payClaim(string memory claimId, string memory txHash) external onlyRole(ADMIN_ROLE) nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.claimant != address(0), "Claim does not exist");
        require(claim.status == ClaimStatus.Approved, "Claim not approved");
        
        // Verificar se o pool tem liquidez suficiente
        require(hasEnoughLiquidity(claim.amount), "Insufficient pool liquidity");
        
        // Atualizar status
        claim.status = ClaimStatus.Paid;
        claim.updatedAt = block.timestamp;
        claim.paymentTxHash = txHash;
        
        // Atualizar contadores
        claimsPaid = claimsPaid.add(1);
        totalPoolValue = totalPoolValue.sub(claim.amount);
        
        // Transferir tokens para o reclamante
        require(token.transfer(claim.claimant, claim.amount), "Payment failed");
        
        // Marcar a apólice como inativa se o pagamento for igual à cobertura
        Policy storage policy = policies[claim.policyId];
        if (claim.amount >= policy.coverageAmount) {
            policy.active = false;
        }
        
        emit ClaimPaid(claimId, claim.claimant, claim.amount);
    }
    
    /**
     * @dev Recalcula as ações do pool para todos os contribuintes
     */
    function _recalculatePoolShares() internal {
        if (totalPoolValue == 0 || contributorList.length == 0) return;
        
        for (uint256 i = 0; i < contributorList.length; i++) {
            address contributor = contributorList[i];
            uint256 contributorAmount = contributors[contributor].amount;
            
            // Calcular a porcentagem (poolShare é em pontos de porcentagem, 10000 = 100%)
            contributors[contributor].poolShare = contributorAmount.mul(10000).div(totalPoolValue);
        }
    }
    
    /**
     * @dev Calcula e reclama recompensas para um contribuinte
     * @return amount Valor das recompensas
     */
    function claimRewards() external nonReentrant returns (uint256) {
        require(!paused, "Pool is paused");
        require(contributors[msg.sender].amount > 0, "Not a contributor");
        
        uint256 lastClaimTime = contributors[msg.sender].lastRewardClaim;
        uint256 timeElapsed = block.timestamp.sub(lastClaimTime);
        
        // Calcular as recompensas (APY / 31536000 segundos por ano * tempo decorrido * valor)
        uint256 rewardAmount = contributors[msg.sender].amount
            .mul(averageAPY)
            .mul(timeElapsed)
            .div(31536000)
            .div(10000); // APY é em centésimos de porcentagem
        
        // Atualizar o último tempo de reivindicação
        contributors[msg.sender].lastRewardClaim = block.timestamp;
        
        // Transferir tokens para o usuário
        require(token.transfer(msg.sender, rewardAmount), "Reward transfer failed");
        
        return rewardAmount;
    }
    
    /**
     * @dev Atualiza a taxa APY
     * @param _averageAPY Nova taxa APY (em centésimos de porcentagem)
     */
    function updateAPY(uint256 _averageAPY) external onlyRole(ADMIN_ROLE) {
        averageAPY = _averageAPY;
    }
    
    /**
     * @dev Atualiza a razão mínima de reserva
     * @param _minimumReserveRatio Nova razão mínima de reserva
     */
    function updateMinimumReserveRatio(uint256 _minimumReserveRatio) external onlyRole(ADMIN_ROLE) {
        minimumReserveRatio = _minimumReserveRatio;
    }
    
    /**
     * @dev Retorna o número de membros com uma função específica
     * @param role Função a ser consultada
     * @return count Número de membros
     */
    function getRoleMemberCount(bytes32 role) public view returns (uint256) {
        return 5; // Simulado para este exemplo - normalmente seria dinâmico
    }
}
`;

export const InsuranceClaimOracleContract = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@chainlink/contracts/src/v0.8/ChainlinkClient.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title InsuranceClaimOracle
 * @dev Contrato que usa Chainlink para verificar eventos externos para validar sinistros
 */
contract InsuranceClaimOracle is ChainlinkClient, Ownable {
    using Chainlink for Chainlink.Request;
    
    address private oracle;
    bytes32 private jobId;
    uint256 private fee;
    
    // Mapeamento de solicitações de verificação
    mapping(bytes32 => string) public requestToClaim;
    
    // Eventos
    event ClaimVerificationRequested(bytes32 indexed requestId, string claimId);
    event ClaimVerificationResult(string claimId, bool result);
    
    /**
     * @dev Construtor que configura o contrato
     * @param _link Endereço do token LINK
     * @param _oracle Endereço do oráculo
     * @param _jobId ID do job Chainlink
     * @param _fee Taxa do oráculo
     */
    constructor(
        address _link,
        address _oracle,
        bytes32 _jobId,
        uint256 _fee
    ) {
        setChainlinkToken(_link);
        oracle = _oracle;
        jobId = _jobId;
        fee = _fee;
    }
    
    /**
     * @dev Solicita a verificação de um sinistro
     * @param _claimId ID do sinistro
     * @param _apiUrl URL da API a ser consultada
     * @param _path Caminho do JSON para o resultado
     */
    function requestClaimVerification(
        string memory _claimId,
        string memory _apiUrl,
        string memory _path
    ) public returns (bytes32 requestId) {
        Chainlink.Request memory request = buildChainlinkRequest(
            jobId,
            address(this),
            this.fulfill.selector
        );
        
        request.add("get", _apiUrl);
        request.add("path", _path);
        
        requestId = sendChainlinkRequestTo(oracle, request, fee);
        requestToClaim[requestId] = _claimId;
        
        emit ClaimVerificationRequested(requestId, _claimId);
        
        return requestId;
    }
    
    /**
     * @dev Callback chamado pelo oráculo com o resultado
     * @param _requestId ID da solicitação
     * @param _result Resultado (1 para verdadeiro, 0 para falso)
     */
    function fulfill(bytes32 _requestId, uint256 _result) public recordChainlinkFulfillment(_requestId) {
        string memory claimId = requestToClaim[_requestId];
        bool result = _result > 0;
        
        emit ClaimVerificationResult(claimId, result);
        
        // Aqui você poderia chamar outro contrato para processar o resultado
        // Por exemplo, o contrato P2PInsurancePool
    }
    
    /**
     * @dev Atualiza o endereço do oráculo
     * @param _oracle Novo endereço do oráculo
     */
    function setOracle(address _oracle) external onlyOwner {
        oracle = _oracle;
    }
    
    /**
     * @dev Atualiza o ID do job
     * @param _jobId Novo ID do job
     */
    function setJobId(bytes32 _jobId) external onlyOwner {
        jobId = _jobId;
    }
    
    /**
     * @dev Atualiza a taxa do oráculo
     * @param _fee Nova taxa
     */
    function setFee(uint256 _fee) external onlyOwner {
        fee = _fee;
    }
    
    /**
     * @dev Retira tokens LINK
     */
    function withdrawLink() external onlyOwner {
        LinkTokenInterface link = LinkTokenInterface(chainlinkTokenAddress());
        require(link.transfer(msg.sender, link.balanceOf(address(this))), "Unable to transfer");
    }
}
`;

export const getCombinedABI = () => {
  // Normalmente você compilaria os contratos e extrairia os ABIs
  // Para simplificar, estamos criando um ABI simplificado manualmente
  return [
    {
      "name": "P2PInsurancePool",
      "abi": [
        // Funções principais
        {
          "inputs": [{"name": "amount", "type": "uint256"}],
          "name": "contribute",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [{"name": "amount", "type": "uint256"}],
          "name": "withdraw",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [
            {"name": "policyId", "type": "string"},
            {"name": "coverageAmount", "type": "uint256"},
            {"name": "premium", "type": "uint256"},
            {"name": "duration", "type": "uint256"},
            {"name": "riskType", "type": "string"}
          ],
          "name": "createPolicy",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [
            {"name": "claimId", "type": "string"},
            {"name": "policyId", "type": "string"},
            {"name": "amount", "type": "uint256"},
            {"name": "reason", "type": "string"},
            {"name": "evidence", "type": "string"}
          ],
          "name": "createClaim",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [],
          "name": "claimRewards",
          "outputs": [{"name": "", "type": "uint256"}],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [{"name": "claimId", "type": "string"}, {"name": "approve", "type": "bool"}],
          "name": "voteClaim",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        // Views
        {
          "inputs": [],
          "name": "totalPoolValue",
          "outputs": [{"name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        },
        {
          "inputs": [],
          "name": "activeContributors",
          "outputs": [{"name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        },
        {
          "inputs": [],
          "name": "claimsPaid",
          "outputs": [{"name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        },
        {
          "inputs": [],
          "name": "averageAPY",
          "outputs": [{"name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        }
      ]
    },
    {
      "name": "InsuranceClaimOracle",
      "abi": [
        {
          "inputs": [
            {"name": "_claimId", "type": "string"},
            {"name": "_apiUrl", "type": "string"},
            {"name": "_path", "type": "string"}
          ],
          "name": "requestClaimVerification",
          "outputs": [{"name": "requestId", "type": "bytes32"}],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [{"name": "_requestId", "type": "bytes32"}, {"name": "_result", "type": "uint256"}],
          "name": "fulfill",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ]
    }
  ];
};
